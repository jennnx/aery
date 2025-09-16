import { z } from 'zod';
import { zid } from 'convex-helpers/server/zod';
import { requireAuth } from '../users/utils';
import type { Id } from '../_generated/dataModel';
import { zQuery } from '../utils/zod';

// Returns the ideation job for the current user scoped to a business profile
export const getIdeationStatus = zQuery({
  args: {
    businessProfileId: z.union([zid('businessProfiles'), z.null()]),
    ideationId: z.union([zid('quizIdeations'), z.null()]),
  },
  handler: async (ctx, args) => {
    const me = await requireAuth(ctx);
    // If a specific ideationId is provided, return that row if it belongs to the user
    if (args.ideationId) {
      const row = await ctx.db.get(args.ideationId);
      if (!row || row.userId !== me.workosUserId) return null;
      return {
        ideationId: row._id,
        state: row.state,
        step: row.step,
        workflowId: row.workflowId ?? null,
        result: row.result ?? null,
        preferences: row.preferences ?? null,
      } as const;
    }
    if (args.businessProfileId === null) return null;
    const businessProfileId: Id<'businessProfiles'> = args.businessProfileId;

    const row = await ctx.db
      .query('quizIdeations')
      .withIndex('by_user_and_profile', q =>
        q
          .eq('userId', me.workosUserId)
          .eq('businessProfileId', businessProfileId)
      )
      .order('desc')
      .first();

    if (!row) return null;

    return {
      ideationId: row._id,
      state: row.state,
      step: row.step,
      workflowId: row.workflowId ?? null,
      result: row.result ?? null,
      preferences: row.preferences ?? null,
    } as const;
  },
});
