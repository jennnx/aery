import { internalMutation } from '../_generated/server';
import { v } from 'convex/values';

type SubscriptionStatus =
  | 'incomplete'
  | 'incomplete_expired'
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'unpaid';

export const setUserStripeCustomerId = internalMutation({
  args: { userId: v.id('users'), stripeCustomerId: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const u = await ctx.db.get(args.userId);
    if (!u) throw new Error('User not found');
    await ctx.db.patch(args.userId, {
      stripeCustomerId: args.stripeCustomerId,
    });
    return null;
  },
});

export const setSubscriptionState = internalMutation({
  args: {
    userId: v.id('users'),
    stripeSubscriptionId: v.string(),
    currentPeriodStart: v.number(),
    status: v.union(
      v.literal('incomplete'),
      v.literal('incomplete_expired'),
      v.literal('trialing'),
      v.literal('active'),
      v.literal('past_due'),
      v.literal('canceled'),
      v.literal('unpaid')
    ),
    planTier: v.union(
      v.literal('launch'),
      v.literal('pro'),
      v.literal('scale')
    ),
    billingInterval: v.union(v.literal('month'), v.literal('year')),
    currentPeriodEnd: v.number(),
    cancelAtPeriodEnd: v.boolean(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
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
