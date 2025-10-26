import { AnswerSchema } from '@aery/types';
import { zid } from 'convex-helpers/server/zod';
import stringify from 'fast-json-stable-stringify';
import { z } from 'zod';
import { internal } from '../_generated/api';
import type { Doc } from '../_generated/dataModel';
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
  ...CommonSubmissionArgs,
});

const PreviewSubmissionArgs = z.object({
  flow: z.literal('preview'),
  draftId: zid('quizDrafts'),
  ...CommonSubmissionArgs,
});

export const storeSubmission = zMutation({
  args: { submission: HostedSubmissionArgs },
  handler: async (ctx, { submission }): Promise<undefined> => {
    const release = await ctx.db.get(submission.releaseId);
    if (!release) {
      throw new Error('Release not found');
    }

    const result = await ctx.db.insert('submissions', {
      quizId: release.quizId,
      releaseId: release._id,
      draftId: null,
      source: 'hosted',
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

    await ctx.db.insert('leads', {
      quizId: submission.quizId,
      businessProfileId: quiz.businessProfileId,
      releaseId: submission.releaseId,
      submissionId,
      pii: leadData.pii,
      leadScore: leadData.leadScore,
      notes: leadData.notes ?? '',
    });
  },
});
