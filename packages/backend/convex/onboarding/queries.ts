import { v } from 'convex/values';
import { query } from '../_generated/server';
import { ensureBusinessProfileOwnedBy } from '../users/ownership';
import { requireAuth } from '../users/utils';

type ProfilingStatus = {
  state: 'pending' | 'inProgress' | 'success' | 'failed' | 'canceled' | 'unknown';
  completedAt: number | null;
};

export const getProfilingJobStatus = query({
  args: {
    jobId: v.id('_scheduled_functions'),
  },
  returns: v.object({
    state: v.union(
      v.literal('pending'),
      v.literal('inProgress'),
      v.literal('success'),
      v.literal('failed'),
      v.literal('canceled'),
      v.literal('unknown')
    ),
    completedAt: v.union(v.number(), v.null()),
  }),
  handler: async (ctx, args): Promise<ProfilingStatus> => {
    const user = await requireAuth(ctx);

    const me = await ctx.db
      .query('users')
      .withIndex('by_workos_user_id', q => q.eq('workosUserId', user.workosUserId))
      .first();

    const jobIds = me?.profilingJobIds ?? [];
    if (!jobIds.some(id => id === args.jobId)) {
      return { state: 'unknown', completedAt: null };
    }

    const job = await ctx.db.system.get(args.jobId);
    const kind = (job?.state?.kind ?? 'pending') as
      | 'pending'
      | 'inProgress'
      | 'success'
      | 'failed'
      | 'canceled';

    return { state: kind, completedAt: null };
  },
});

export const getBusinessProfileSnapshot = query({
  args: {
    businessProfileId: v.id('businessProfiles'),
  },
  returns: v.union(
    v.null(),
    v.object({
      name: v.string(),
      summary: v.union(v.string(), v.null()),
      research: v.union(v.string(), v.null()),
      websiteUrl: v.union(v.string(), v.null()),
    })
  ),
  handler: async (
    ctx,
    args
  ): Promise<{
    name: string;
    summary: string | null;
    research: string | null;
    websiteUrl: string | null;
  } | null> => {
    const user = await requireAuth(ctx);
    const profile = await ensureBusinessProfileOwnedBy(
      ctx,
      args.businessProfileId,
      user.workosUserId
    );

    if (!profile) return null;

    return {
      name: profile.name,
      summary: profile.summary ?? null,
      research: profile.research ?? null,
      websiteUrl: profile.websiteUrl ?? null,
    };
  },
});

export const getInProgressOnboardingQuiz = query({
  args: {
    businessProfileId: v.id('businessProfiles'),
  },
  returns: v.union(v.null(), v.id('quizzes')),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ensureBusinessProfileOwnedBy(ctx, args.businessProfileId, user.workosUserId);

    const quizzes = await ctx.db
      .query('quizzes')
      .withIndex('by_user_and_profile', q =>
        q.eq('userId', user.workosUserId).eq('businessProfileId', args.businessProfileId)
      )
      .order('desc')
      .collect();

    for (const quiz of quizzes) {
      if (!quiz.creationJobId) continue;

      try {
        const job = await ctx.db.system.get(quiz.creationJobId);
        const kind = job?.state?.kind;
        if (kind === 'pending' || kind === 'inProgress' || kind === 'failed') {
          return quiz._id;
        }
      } catch {}
    }

    return null;
  },
});
