import { AnswerSchema } from '@aery/types';
import { zid } from 'convex-helpers/server/zod';
import stringify from 'fast-json-stable-stringify';
import { z } from 'zod';
import { internal } from '../_generated/api';
import type { Doc, Id } from '../_generated/dataModel';
import { computeHash } from '../lib/compute_hash';
import { requireAuth } from '../users/utils';
import { zInternalMutation, zMutation } from '../utils/zod';
import { LeadProcessingOutputSchema } from './types';

const CommonSubmissionArgs = {
  answers: z.array(z.union([AnswerSchema, z.null()])),
  resultMdx: z.string().min(1),
} as const;

const HostedSubmissionArgs = z.object({
  flow: z.literal('hosted'),
  releaseId: zid('quizReleases'),
  sessionId: zid('quizSessions'),
  delivery: z.union([z.literal('hosted'), z.literal('embed')]),
  ...CommonSubmissionArgs,
});

const PreviewSubmissionArgs = z.object({
  flow: z.literal('preview'),
  draftId: zid('quizDrafts'),
  ...CommonSubmissionArgs,
});

export const storeSubmission = zMutation({
  args: { submission: HostedSubmissionArgs },
  handler: async (ctx, { submission }) => {
    const release = await ctx.db.get(submission.releaseId);
    if (!release) {
      throw new Error('Release not found');
    }

    const result = await ctx.db.insert('submissions', {
      quizId: release.quizId,
      releaseId: release._id,
      draftId: null,
      source: 'hosted',
      clientSessionId: submission.sessionId,
      delivery: submission.delivery,
      answers: submission.answers,
      markdownResult: submission.resultMdx.trim(),
    });

    const details = await ctx.runQuery(internal.runtime.queries._internalGetSubmissionDetails, {
      submissionId: result,
    });

    // FUTURE: Check here if consume is valid/goes over credit
    await ctx.runMutation(internal.billing.usage.mutations.consume, {
      event: {
        eventType: 'LEAD_CAPTURED',
        businessProfileId: details.businessProfileId,
        quizId: details.quizId,
        userId: details.quizOwnerId,
        idempotencyKey: await computeHash(submission.resultMdx),
      },
    });

    ctx.scheduler.runAfter(0, internal.runtime.actions._internalGenerateLead, {
      submissionId: result,
    });

    // Best-effort: mark the session as completed (idempotent)
    try {
      const session = await ctx.db.get(submission.sessionId);
      if (session && !session.completedAt) {
        await ctx.db.patch(submission.sessionId, { completedAt: Date.now() });
      }
    } catch {
      // ignore errors
    }

    return result;
  },
});

export const previewStoreSubmission = zMutation({
  args: { submission: PreviewSubmissionArgs },
  handler: async (ctx, { submission }): Promise<{ submissionPreview: string; quizId: string }> => {
    const me = await requireAuth(ctx);

    const draft = await ctx.db.get(submission.draftId);
    if (!draft) {
      throw new Error('Draft not found');
    }

    const quiz = await ctx.db.get(draft.quizId);
    if (!quiz) {
      throw new Error('Quiz not found');
    }

    // Consume usage event for preview result generation
    // Idempotency key is based on result content - each unique result consumes credits
    // This ensures that different quiz attempts/answer sets are charged separately
    const idempotencyKey = await computeHash(submission.resultMdx);
    await ctx.runMutation(internal.billing.usage.mutations.consume, {
      event: {
        eventType: 'PREVIEW_RESULT',
        userId: me.workosUserId,
        businessProfileId: quiz.businessProfileId,
        quizId: quiz._id,
        idempotencyKey,
      },
    });

    const previewSubmission = {
      quizId: draft.quizId,
      releaseId: quiz?.activeReleaseId ?? null,
      draftId: draft._id,
      source: 'preview' as const,
      answers: submission.answers,
      markdownResult: submission.resultMdx.trim(),
    } satisfies Omit<Doc<'submissions'>, '_id' | '_creationTime'>;

    return {
      submissionPreview: stringify(previewSubmission),
      quizId: draft.quizId,
    };
  },
});

export const _internalSaveLeadData = zInternalMutation({
  args: { submissionId: zid('submissions'), leadData: LeadProcessingOutputSchema },
  handler: async (ctx, { submissionId, leadData }) => {
    const submission = await ctx.db.get(submissionId);
    if (!submission) {
      throw new Error('Submission not found');
    }

    if (!submission.releaseId) {
      throw new Error('Cannot create lead from preview submission');
    }

    const release = await ctx.db.get(submission.releaseId);
    if (!release) {
      throw new Error('Release not found');
    }

    const quiz = await ctx.db.get(submission.quizId);
    if (!quiz) {
      throw new Error('Quiz not found');
    }

    const leadId = await ctx.db.insert('leads', {
      quizId: submission.quizId,
      businessProfileId: quiz.businessProfileId,
      releaseId: submission.releaseId,
      submissionId,
      pii: leadData.pii,
      leadScore: leadData.leadScore,
      notes: leadData.notes ?? '',
    });

    ctx.scheduler.runAfter(0, internal.crm.actions._internalSyncLead, { leadId });

    return leadId;
  },
});

// =============================================================================
// RUNTIME SESSIONS (PUBLIC)
// =============================================================================

const SessionSourceSchema = z.union([z.literal('hosted'), z.literal('embed')]);

const UTMArgsSchema = z
  .object({
    source: z.string().optional(),
    medium: z.string().optional(),
    campaign: z.string().optional(),
    content: z.string().optional(),
    term: z.string().optional(),
  })
  .optional();

function normalizeReferrer(input: string | undefined): string | undefined {
  if (!input) return undefined;
  try {
    const url = new URL(input);
    return url.href;
  } catch {
    return undefined;
  }
}

function normalizeUserAgent(input: string | undefined): string | undefined {
  if (!input) return undefined;
  const trimmed = input.trim();
  if (trimmed === '') return undefined;
  // Limit length to prevent oversized headers being stored
  return trimmed.length > 512 ? trimmed.slice(0, 512) : trimmed;
}

function normalizeEmbedHost(input: string | undefined): string | undefined {
  if (!input) return undefined;
  const raw = input.trim();
  if (raw === '') return undefined;
  // If it looks like a URL, extract host; otherwise, a minimal sanitize
  try {
    const url = new URL(raw);
    return url.host.toLowerCase();
  } catch {
    // Strip path/query if accidentally included, keep simple hostname characters
    const withoutSlash = raw.split('/')[0] ?? raw;
    const sanitized = withoutSlash.toLowerCase().replace(/[^a-z0-9.-]/g, '');
    return sanitized || undefined;
  }
}

// Create a new session for a release and return its id
export const createSession = zMutation({
  args: {
    releaseId: zid('quizReleases'),
    source: SessionSourceSchema,
    utm: UTMArgsSchema,
    referrer: z.string().optional(),
    embedHost: z.string().optional(),
    userAgent: z.string().optional(),
  },
  handler: async (
    ctx,
    { releaseId, source, utm, referrer, embedHost, userAgent }
  ): Promise<{ sessionId: Id<'quizSessions'> }> => {
    const release = await ctx.db.get(releaseId);
    if (!release) {
      throw new Error('Release not found');
    }

    const sessionId = await ctx.db.insert('quizSessions', {
      quizId: release.quizId,
      releaseId: release._id,
      source,
      utm: utm ?? undefined,
      referrer: normalizeReferrer(referrer),
      embedHost: normalizeEmbedHost(embedHost),
      userAgent: normalizeUserAgent(userAgent),
    });

    return { sessionId };
  },
});

// Mark session as started (idempotent, preserves earliest timestamp)
export const startSession = zMutation({
  args: { sessionId: zid('quizSessions') },
  handler: async (ctx, { sessionId }): Promise<void> => {
    const session = await ctx.db.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const now = Date.now();
    if (session.startedAt === undefined) {
      await ctx.db.patch(sessionId, { startedAt: now });
      return;
    }
    // Guardrail 7c: overwrite only if new value is earlier
    if (now < session.startedAt) {
      await ctx.db.patch(sessionId, { startedAt: now });
    }
  },
});

// Mark session as completed (idempotent, preserves earliest completion)
export const completeSession = zMutation({
  args: { sessionId: zid('quizSessions') },
  handler: async (ctx, { sessionId }): Promise<void> => {
    const session = await ctx.db.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const now = Date.now();
    if (session.completedAt === undefined) {
      await ctx.db.patch(sessionId, { completedAt: now });
      return;
    }
    // Guardrail 7c: overwrite only if new value is earlier
    if (now < session.completedAt) {
      await ctx.db.patch(sessionId, { completedAt: now });
    }
  },
});

// Internal helper to record result generation latency
export const _internalMarkGenerationMs = zInternalMutation({
  args: { sessionId: zid('quizSessions'), ms: z.number().min(0) },
  handler: async (ctx, { sessionId, ms }) => {
    const session = await ctx.db.get(sessionId);
    if (!session) return;
    if (session.resultGenerationMs === undefined) {
      await ctx.db.patch(sessionId, { resultGenerationMs: ms });
    }
  },
});

// =============================================================================
// IMPRESSIONS (PUBLIC)
// =============================================================================

export const recordImpression = zMutation({
  args: { quizId: zid('quizzes'), deviceId: z.string().min(6) },
  handler: async (ctx, { quizId, deviceId }): Promise<{ created: boolean }> => {
    const hash = await computeHash(deviceId);
    const existing = await ctx.db
      .query('quizImpressions')
      .withIndex('by_quiz_and_device', q => q.eq('quizId', quizId).eq('deviceIdHash', hash))
      .unique();
    if (existing) return { created: false };
    await ctx.db.insert('quizImpressions', { quizId, deviceIdHash: hash });
    return { created: true };
  },
});
