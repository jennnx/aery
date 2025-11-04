import z from 'zod';
import type { Doc, Id } from '../_generated/dataModel';
import type { PlanTier, SubscriptionStatus } from '../types';
import { zInternalQuery, zQuery } from '../utils/zod';
import { auth, requireAuth } from './utils';

export const isOnboarded = zQuery({
  args: {},
  handler: async (ctx): Promise<boolean> => {
    const user = await requireAuth(ctx);
    return user.isOnboarded;
  },
});

export const authState = zQuery({
  args: {},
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
    const activeProfile = activeProfileRaw && !activeProfileRaw.isDeleted ? activeProfileRaw : null;
    const activeProfileId = activeProfile ? activeProfile._id : null;

    const planTier: PlanTier | null = self?.planTier ?? null;
    const subscriptionStatus: SubscriptionStatus | null = self?.subscriptionStatus ?? null;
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
export const me = zQuery({
  args: {},
  handler: async ctx => {
    const user = await requireAuth(ctx);
    return user;
  },
});

export const userExists = zInternalQuery({
  args: { workosUserId: z.string() },
  handler: async (ctx, { workosUserId }) => {
    const user = await ctx.db
      .query('users')
      .withIndex('by_workos_user_id', q => q.eq('workosUserId', workosUserId))
      .first();

    return !!user;
  },
});
