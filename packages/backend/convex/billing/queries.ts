import { query } from '../_generated/server';
import type { QueryCtx } from '../_generated/server';
import { v } from 'convex/values';
import { requireAuth } from '../users/utils';
import { getPlanUsageForUser } from './usage';

export const billingState = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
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
    })
  ),
  handler: async (ctx: QueryCtx) => {
    const user = await requireAuth(ctx);
    const userDoc = await ctx.db.get(user.convexUserId);
    if (!userDoc) return null;
    return {
      planTier: (userDoc.planTier as 'launch' | 'pro' | 'scale' | null) ?? null,
      subscriptionStatus:
        (userDoc.subscriptionStatus as
          | 'incomplete'
          | 'incomplete_expired'
          | 'trialing'
          | 'active'
          | 'past_due'
          | 'canceled'
          | 'unpaid'
          | null) ?? null,
    };
  },
});

export const planUsage = query({
  args: {},
  handler: async ctx => {
    const user = await requireAuth(ctx);
    const usage = await getPlanUsageForUser(
      ctx,
      user.convexUserId,
      user.activeBusinessProfileId
    );

    return usage;
  },
});

export const findUserByStripeCustomerId = query({
  args: { stripeCustomerId: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id('users'),
      stripeCustomerId: v.optional(v.string()),
    })
  ),
  handler: async (ctx: QueryCtx, args: { stripeCustomerId: string }) => {
    const u = await ctx.db
      .query('users')
      .withIndex('by_stripe_customer_id', q =>
        q.eq('stripeCustomerId', args.stripeCustomerId)
      )
      .first();
    if (!u) return null;
    return { _id: u._id, stripeCustomerId: u.stripeCustomerId };
  },
});
