import { zid } from 'convex-helpers/server/zod';
import type { Id } from '../_generated/dataModel';
import { ensureBusinessProfileOwnedBy } from '../users/ownership';
import { requireAuth } from '../users/utils';
import { zQuery } from '../utils/zod';

type ProfilingStatus = {
  state: 'pending' | 'inProgress' | 'success' | 'failed' | 'canceled' | 'unknown';
  completedAt: number | null;
};

export const getProfilingJobStatus = zQuery({
  args: {
    jobId: zid('_scheduled_functions'),
  },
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

export const getBusinessProfileSnapshot = zQuery({
  args: {
    businessProfileId: zid('businessProfiles'),
  },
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

export const getInProgressOnboardingQuiz = zQuery({
  args: {
    businessProfileId: zid('businessProfiles'),
  },
  handler: async (ctx, args): Promise<Id<'quizzes'> | null> => {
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
