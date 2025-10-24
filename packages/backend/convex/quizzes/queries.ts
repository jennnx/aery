import { QuizDraftPayloadSchema } from '@aery/types';
import { v } from 'convex/values';
import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { query } from '../_generated/server';
import { calculateAverageLeadScore } from '../leads/utils';
import type { Id } from '../types';
import { ensureQuizOwnedBy, getOwnedQuizOrNull } from '../users/ownership';
import { requireAuth } from '../users/utils';
import { zQuery } from '../utils/zod';

// Return the single draft for a quiz, or null if none exists.
// Shape: { draftId, payload, updatedAt } | null
export const getDraft = query({
  args: { quizId: v.id('quizzes') },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const quiz = await getOwnedQuizOrNull(ctx, args.quizId, user.workosUserId);
    if (!quiz) return null;

    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    if (!draft) return null;

    // Must explicitly parse here because `zodToConvex` does not perform refine logic in validation
    const payload = QuizDraftPayloadSchema.parse(draft.payload);

    return {
      draftId: draft._id,
      payload,
      updatedAt: draft.updatedAt,
    };
  },
});

// Get quiz summary for editor agent
export const getQuizSummary = query({
  args: {
    quizId: v.id('quizzes'),
  },
  returns: v.object({
    purpose: v.string(),
    title: v.string(),
    numQuestions: v.number(),
    questions: v.array(
      v.object({
        index: v.number(),
        prompt: v.string(),
      })
    ),
  }),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    // Verify ownership
    await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);

    // Get quiz basic info
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz) {
      throw new Error('Quiz not found');
    }

    // Get the current draft
    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    const questions = draft?.payload?.Q || [];

    return {
      purpose: quiz.purpose,
      title: quiz.title,
      numQuestions: questions.length,
      questions: questions.map((q: { prompt?: string }, index: number) => ({
        index,
        prompt: q.prompt || '',
      })),
    };
  },
});

// Fetch quiz meta by id for editor (slug, title, activeReleaseId)
export const getQuizMeta = zQuery({
  args: { quizId: zid('quizzes') },
  returns: z.union([
    z.object({
      title: z.string(),
      purpose: z.string(),
      slug: z.string(),
      activeReleaseId: z.union([zid('quizReleases'), z.null()]),
      businessProfileId: zid('businessProfiles'),
    }),
    z.null(),
  ]),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const quiz = await getOwnedQuizOrNull(ctx, args.quizId, user.workosUserId);
    if (!quiz) return null;
    return {
      title: quiz.title,
      purpose: quiz.purpose,
      slug: quiz.slug,
      activeReleaseId: quiz.activeReleaseId,
      businessProfileId: quiz.businessProfileId,
    } as const;
  },
});

// List data for the quizzes page
export const listForActiveProfile = zQuery({
  args: {},
  handler: async ctx => {
    const user = await requireAuth(ctx);
    const profileId = user.activeBusinessProfileId;
    if (!profileId) {
      return [];
    }

    const quizzes = await ctx.db
      .query('quizzes')
      .withIndex('by_user_and_profile', q =>
        q.eq('userId', user.workosUserId).eq('businessProfileId', profileId)
      )
      .order('desc')
      .collect();

    const leads = await ctx.db
      .query('leads')
      .withIndex('by_profile', q => q.eq('businessProfileId', profileId))
      .collect();

    const leadCounts = leads.reduce(
      (acc, lead) => {
        acc[lead.quizId] = (acc[lead.quizId] || 0) + 1;
        return acc;
      },
      {} as Record<Id<'quizzes'>, number>
    );

    return quizzes.map(quiz => ({
      ...quiz,
      leads: leadCounts[quiz._id] || 0,
    }));
  },
});

// List releases for a quiz (descending by version) and include the activeReleaseId
export const listReleasesForQuiz = zQuery({
  args: { quizId: zid('quizzes') },
  returns: z.object({
    activeReleaseId: z.union([zid('quizReleases'), z.null()]),
    releases: z.array(
      z.object({
        _id: zid('quizReleases'),
        version: z.number(),
        publishedAt: z.number(),
        publishedBy: z.string(),
      })
    ),
  }),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const quiz = await getOwnedQuizOrNull(ctx, args.quizId, user.workosUserId);
    if (!quiz) return { activeReleaseId: null, releases: [] };

    const rows = await ctx.db
      .query('quizReleases')
      .withIndex('by_quiz_version', q => q.eq('quizId', args.quizId))
      .order('desc')
      .collect();

    return {
      activeReleaseId: quiz.activeReleaseId,
      releases: rows.map(r => ({
        _id: r._id,
        version: r.version,
        publishedAt: r.publishedAt,
        publishedBy: r.publishedBy,
      })),
    };
  },
});

// Creation status by quizId based on stored creationJobId
export const getQuizCreationStatus = zQuery({
  args: { quizId: zid('quizzes') },
  returns: z.object({
    state: z.union([
      z.literal('idle'),
      z.literal('pending'),
      z.literal('inProgress'),
      z.literal('success'),
      z.literal('failed'),
      z.literal('canceled'),
    ]),
    jobId: z.union([zid('_scheduled_functions'), z.null()]),
  }),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const quiz = await getOwnedQuizOrNull(ctx, args.quizId, user.workosUserId);
    if (!quiz) return { state: 'idle' as const, jobId: null };

    const jobId = quiz.creationJobId ?? null;
    if (!jobId) return { state: 'idle' as const, jobId: null };

    try {
      const job = await ctx.db.system.get(jobId);
      const kind = (job?.state?.kind ?? 'pending') as
        | 'pending'
        | 'inProgress'
        | 'success'
        | 'failed'
        | 'canceled';
      // Map directly to our union with an 'idle' fallback handled above
      return { state: kind, jobId } as const;
    } catch {
      // If we cannot read the job, assume idle (defensive)
      return { state: 'idle' as const, jobId: null };
    }
  },
});

// Re-export runtime query here to maintain backwards compatibility for clients
// that still reference `api.quizzes.queries.getRuntimeReleaseBySlug`.
export { getRuntimeReleaseBySlug } from '../runtime/queries';

// Status query: returns a running/scheduled quiz-creation job id if any, else null
export const getRunningQuizCreationJobId = query({
  args: {},
  returns: v.union(v.id('_scheduled_functions'), v.null()),
  handler: async ctx => {
    const user = await requireAuth(ctx);
    const ids = (
      await ctx.db
        .query('users')
        .withIndex('by_workos_user_id', q => q.eq('workosUserId', user.workosUserId))
        .first()
    )?.quizCreationJobIds;
    const jobIds = ids ?? [];
    for (const id of jobIds) {
      const job = await ctx.db.system.get(id);
      const kind = job?.state?.kind;
      if (kind === 'pending' || kind === 'inProgress') {
        return id;
      }
    }
    return null;
  },
});

// Status query: return the last quiz creation result (quizId + createdAt) if present
export const getQuizDetail = zQuery({
  args: { quizId: zid('quizzes') },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const quiz = await getOwnedQuizOrNull(ctx, args.quizId, user.workosUserId);
    if (!quiz) {
      return null;
    }

    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    const leads = await ctx.db
      .query('leads')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .order('desc')
      .collect();

    const recentLeads = leads.slice(0, 10).map(lead => ({
      id: lead._id,
      name: formatLeadName(lead.pii),
      email: lead.pii.email ?? null,
      capturedAt: lead._creationTime,
      leadScore: lead.leadScore ?? null,
      intent: deriveLeadIntent(lead.leadScore),
    }));

    const averageLeadScore = calculateAverageLeadScore(leads.map(lead => lead.leadScore));

    const now = truncateToDay(Date.now());
    const start = now - 6 * DAY_MS;
    const buckets = new Map<number, number>();
    for (let day = start; day <= now; day += DAY_MS) {
      buckets.set(day, 0);
    }
    for (const lead of leads) {
      const day = truncateToDay(lead._creationTime);
      if (day >= start) {
        buckets.set(day, (buckets.get(day) ?? 0) + 1);
      }
    }

    const trend = Array.from(buckets.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([date, count]) => ({
        date,
        leads: count,
      }));

    const status: 'active' | 'draft' = quiz.activeReleaseId ? 'active' : 'draft';

    return {
      quiz: {
        title: quiz.title,
        purpose: quiz.purpose,
        slug: quiz.slug,
        liveUrl: quiz.slug ? `https://quiz.tryaery.com/${quiz.slug}` : null,
        status,
        updatedAt: draft?.updatedAt ?? quiz._creationTime,
      },
      metrics: {
        leads: leads.length,
        averageLeadScore,
      },
      trend,
      recentLeads,
    };
  },
});

const DAY_MS = 24 * 60 * 60 * 1000;

function truncateToDay(timestamp: number) {
  return Math.floor(timestamp / DAY_MS) * DAY_MS;
}

function formatLeadName(pii: {
  fullName?: string | null;
  name?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
}) {
  if (pii.fullName && pii.fullName.trim().length > 0) {
    return pii.fullName;
  }
  const combined = [pii.firstName, pii.lastName].filter(Boolean).join(' ').trim();
  if (combined.length > 0) {
    return combined;
  }
  if (pii.name && pii.name.trim().length > 0) {
    return pii.name;
  }
  if (pii.email && pii.email.trim().length > 0) {
    return pii.email;
  }
  return 'Unknown lead';
}

function deriveLeadIntent(score: unknown): 'high' | 'medium' | 'low' | 'unknown' {
  if (typeof score === 'number') {
    if (score >= 80) {
      return 'high';
    }
    if (score >= 60) {
      return 'medium';
    }
    return 'low';
  }
  return 'unknown';
}
