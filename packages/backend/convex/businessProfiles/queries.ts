import { internalQuery, query } from '../_generated/server';
import { v } from 'convex/values';
import { ensureBusinessProfileOwnedBy } from '../users/ownership';
import { makeWorkOSUserId } from '../users/ids';
import { requireAuth } from '../users/utils';
import { toProfilingStatus, type ProfilingStatus } from './utils';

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

export const getProfilingStatus = query({
  args: {},
  handler: async (ctx): Promise<ProfilingStatus | null> => {
    const user = await requireAuth(ctx);

    const profiles = await ctx.db
      .query('businessProfiles')
      .withIndex('by_user_id', q => q.eq('userId', user.workosUserId))
      .collect();

    // Prefer a running job if one exists
    const running = profiles.find(p => p.profilingState === 'running');
    if (running) {
      return toProfilingStatus(running);
    }

    // Prefer the user's active profile if set
    const active = profiles.find(p => p._id === user.activeBusinessProfileId);
    if (active) {
      return toProfilingStatus(active);
    }

    // Otherwise return the most recent
    const latest = profiles.sort(
      (a, b) => b._creationTime - a._creationTime
    )[0];
    if (latest) {
      return toProfilingStatus(latest);
    }
    return null;
  },
});

export const _isProfilingRunning = internalQuery({
  args: { businessProfileId: v.id('businessProfiles') },
  handler: async (ctx, args) => {
    const doc = await ctx.db.get(args.businessProfileId);
    return doc?.profilingState === 'running';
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
