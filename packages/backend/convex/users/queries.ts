import { v } from 'convex/values';
import type { Doc, Id } from '../_generated/dataModel';
import { query } from '../_generated/server';
import type { PlanTier, SubscriptionStatus } from '../types';
import { auth, requireAuth } from './utils';

export const isOnboarded = query({
  args: {},
  returns: v.boolean(),
  handler: async ctx => {
    const user = await requireAuth(ctx);
    return user.isOnboarded;
  },
});

export const authState = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      convexUserId: v.id('users'),
      activeBusinessProfileId: v.union(v.id('businessProfiles'), v.null()),
      activeBusinessProfile: v.union(v.any(), v.null()),
      planTier: v.union(
        v.literal('launch'),
        v.literal('pro'),
        v.literal('scale'),
        v.null()
      ),
      subscriptionStatus: v.union(
        v.literal('incomplete'),
        v.literal('incomplete_expired'),
        v.literal('trialing'),
        v.literal('active'),
        v.literal('past_due'),
        v.literal('canceled'),
        v.literal('unpaid'),
        v.null()
      ),
      isOnboarded: v.boolean(),
    })
  ),
  handler: async (
    ctx
  ): Promise<{
    convexUserId: Id<'users'>;
    activeBusinessProfileId: Id<'businessProfiles'> | null;
    activeBusinessProfile: Doc<'businessProfiles'> | null;
    planTier: PlanTier | null;
    subscriptionStatus: SubscriptionStatus | null;
    isOnboarded: boolean;
  } | null> => {
    const user = await auth(ctx);
    if (!user) return null;
    const self = await ctx.db.get(user.convexUserId);
    const activeProfileRaw = user.activeBusinessProfileId
      ? await ctx.db.get(user.activeBusinessProfileId)
      : null;
    const activeProfile =
      activeProfileRaw && !activeProfileRaw.isDeleted ? activeProfileRaw : null;
    const activeProfileId = activeProfile ? activeProfile._id : null;

    const planTier: PlanTier | null =
      (self?.planTier as PlanTier | undefined) ?? null;
    const subscriptionStatus: SubscriptionStatus | null =
      (self?.subscriptionStatus as SubscriptionStatus | undefined) ?? null;
    return {
      convexUserId: user.convexUserId,
      activeBusinessProfileId: activeProfileId,
      activeBusinessProfile: activeProfile,
      planTier,
      subscriptionStatus,
      isOnboarded: user.isOnboarded,
    };
  },
});

// Helper query for `requireAuth` in contexts like workflows where we don't have direct access to the convex context.
export const me = query({
  args: {},
  returns: v.any(),
  handler: async ctx => {
    const user = await requireAuth(ctx);
    return user;
  },
});
