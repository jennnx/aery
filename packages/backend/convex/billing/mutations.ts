import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { zInternalMutation } from '../utils/zod';

type SubscriptionStatus =
  | 'incomplete'
  | 'incomplete_expired'
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'unpaid';

export const setUserStripeCustomerId = zInternalMutation({
  args: { userId: zid('users'), stripeCustomerId: z.string() },
  handler: async (ctx, args): Promise<null> => {
    const u = await ctx.db.get(args.userId);
    if (!u) throw new Error('User not found');
    await ctx.db.patch(args.userId, {
      stripeCustomerId: args.stripeCustomerId,
    });
    return null;
  },
});

export const setSubscriptionState = zInternalMutation({
  args: {
    userId: zid('users'),
    stripeSubscriptionId: z.string(),
    currentPeriodStart: z.number(),
    status: z.union([
      z.literal('incomplete'),
      z.literal('incomplete_expired'),
      z.literal('trialing'),
      z.literal('active'),
      z.literal('past_due'),
      z.literal('canceled'),
      z.literal('unpaid'),
    ]),
    planTier: z.union([z.literal('launch'), z.literal('pro'), z.literal('scale')]),
    billingInterval: z.union([z.literal('month'), z.literal('year')]),
    currentPeriodEnd: z.number(),
    cancelAtPeriodEnd: z.boolean(),
  },
  handler: async (ctx, args): Promise<null> => {
    const u = await ctx.db.get(args.userId);
    if (!u) throw new Error('User not found');
    await ctx.db.patch(args.userId, {
      stripeSubscriptionId: args.stripeSubscriptionId,
      subscriptionStatus: args.status as SubscriptionStatus,
      planTier: args.planTier,
      billingInterval: args.billingInterval,
      currentPeriodStart: args.currentPeriodStart,
      currentPeriodEnd: args.currentPeriodEnd,
      cancelAtPeriodEnd: args.cancelAtPeriodEnd,
    });
    return null;
  },
});
