import { internalQuery, query } from '../_generated/server';
import { v } from 'convex/values';
import {
  ensureBusinessProfileOwnedBy,
  getOwnedBusinessProfileOrNull,
} from '../users/ownership';
import { makeWorkOSUserId } from '../users/ids';
import { requireAuth } from '../users/utils';

export const getBusinessProfiles = query({
  args: {},
  handler: async ctx => {
    const user = await requireAuth(ctx);

    const businessProfiles = await ctx.db
      .query('businessProfiles')
      .withIndex('by_user_id', q => q.eq('userId', user.workosUserId))
      .collect();

    return businessProfiles;
  },
});

export const getBusinessProfileById = query({
  args: {
    businessProfileId: v.id('businessProfiles'),
  },
  handler: async (ctx, args) => {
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
export const getRunningProfilingJobId = query({
  args: {},
  returns: v.union(v.id('_scheduled_functions'), v.null()),
  handler: async ctx => {
    const me = await requireAuth(ctx);
    const user = await ctx.db
      .query('users')
      .withIndex('by_workos_user_id', q =>
        q.eq('workosUserId', me.workosUserId)
      )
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

export const getBusinessProfile = internalQuery({
  args: { businessProfileId: v.id('businessProfiles') },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    return ensureBusinessProfileOwnedBy(
      ctx,
      args.businessProfileId,
      user.workosUserId
    );
  },
});

// Internal helper for workflows and other server contexts without auth context.
// Validates ownership based on the provided userId rather than ctx.auth.
export const _getBusinessProfileForUser = internalQuery({
  args: {
    businessProfileId: v.id('businessProfiles'),
    workosUserId: v.string(),
  },
  handler: async (ctx, args) =>
    ensureBusinessProfileOwnedBy(
      ctx,
      args.businessProfileId,
      makeWorkOSUserId(args.workosUserId)
    ),
});

export const getActiveBusinessProfileSummary = query({
  args: {},
  handler: async ctx => {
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
