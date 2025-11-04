import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import type { Doc, Id } from '../_generated/dataModel';
import { makeWorkOSUserId } from '../users/ids';
import { ensureBusinessProfileOwnedBy, getOwnedBusinessProfileOrNull } from '../users/ownership';
import { requireAuth } from '../users/utils';
import { zInternalQuery, zQuery } from '../utils/zod';

export const getBusinessProfiles = zQuery({
  args: {},
  handler: async (ctx): Promise<Array<Doc<'businessProfiles'>>> => {
    const user = await requireAuth(ctx);

    const businessProfiles = await ctx.db
      .query('businessProfiles')
      .withIndex('by_user_id', q => q.eq('userId', user.workosUserId))
      .collect();

    return businessProfiles;
  },
});

export const getBusinessProfileById = zQuery({
  args: {
    businessProfileId: zid('businessProfiles'),
  },
  handler: async (ctx, args): Promise<Doc<'businessProfiles'> | null> => {
    const user = await requireAuth(ctx);

    const profile = await getOwnedBusinessProfileOrNull(
      ctx,
      args.businessProfileId,
      user.workosUserId
    );
    if (!profile) return null;
    if (profile.isDeleted) return null;
    return profile;
  },
});

// Internal utility: check if a profiling job is currently running/scheduled for the current user.
// Returns the running/scheduled job id if found, otherwise null.
export const getRunningProfilingJobId = zQuery({
  args: {},
  handler: async (ctx): Promise<Id<'_scheduled_functions'> | null> => {
    const me = await requireAuth(ctx);
    const user = await ctx.db
      .query('users')
      .withIndex('by_workos_user_id', q => q.eq('workosUserId', me.workosUserId))
      .first();
    if (!user) return null;

    const ids = user.profilingJobIds ?? [];
    if (ids.length === 0) return null;

    // Load the corresponding scheduled jobs and find one that's pending or in progress
    for (const id of ids) {
      const job = await ctx.db.system.get(id);
      const kind = job?.state?.kind;
      if (kind === 'pending' || kind === 'inProgress') {
        return id;
      }
    }
    return null;
  },
});

export const getBusinessProfile = zInternalQuery({
  args: { businessProfileId: zid('businessProfiles') },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    return ensureBusinessProfileOwnedBy(ctx, args.businessProfileId, user.workosUserId);
  },
});

// Internal helper for workflows and other server contexts without auth context.
// Validates ownership based on the provided userId rather than ctx.auth.
export const _getBusinessProfileForUser = zInternalQuery({
  args: {
    businessProfileId: zid('businessProfiles'),
    workosUserId: z.string(),
  },
  handler: async (ctx, args) =>
    ensureBusinessProfileOwnedBy(ctx, args.businessProfileId, makeWorkOSUserId(args.workosUserId)),
});

export const getActiveBusinessProfileSummary = zQuery({
  args: {},
  handler: async (ctx): Promise<{ summary: string | undefined; name: string } | null> => {
    const user = await requireAuth(ctx);
    if (!user.activeBusinessProfileId) return null;

    const profile = await ctx.db.get(user.activeBusinessProfileId);
    if (!profile) return null;

    return {
      summary: profile.summary,
      name: profile.name,
    };
  },
});
