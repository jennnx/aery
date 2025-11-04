import { z } from 'zod';
import type { Id } from '../_generated/dataModel';
import { requireAuth } from '../users/utils';
import { zQuery } from '../utils/zod';
import { PLAN_POLICIES } from './policies';

export const billingState = zQuery({
  args: {},
  handler: async (
    ctx
  ): Promise<{
    planTier: 'launch' | 'pro' | 'scale' | null;
    subscriptionStatus:
      | 'incomplete'
      | 'incomplete_expired'
      | 'trialing'
      | 'active'
      | 'past_due'
      | 'canceled'
      | 'unpaid'
      | null;
    billingInterval: 'month' | 'year' | null;
  } | null> => {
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
      billingInterval: (userDoc.billingInterval as 'month' | 'year' | null) ?? null,
    };
  },
});

export const promotionalPricing = zQuery({
  args: {},
  handler: async (
    ctx
  ): Promise<{
    currentPlanTier: 'launch' | 'pro' | 'scale' | null;
    billingInterval: 'month' | 'year' | null;
    launchMonthlyPrice: number;
    launchYearlyPrice: number;
    proMonthlyPrice: number;
    proYearlyPrice: number;
    scaleMonthlyPrice: number;
    scaleYearlyPrice: number;
  } | null> => {
    const user = await requireAuth(ctx);
    const userDoc = await ctx.db.get(user.convexUserId);
    if (!userDoc) return null;

    return {
      currentPlanTier: userDoc.planTier ?? null,
      billingInterval: userDoc.billingInterval ?? null,
      launchMonthlyPrice: PLAN_POLICIES.launch.monthlyPrice,
      launchYearlyPrice: PLAN_POLICIES.launch.yearlyPrice,
      proMonthlyPrice: PLAN_POLICIES.pro.monthlyPrice,
      proYearlyPrice: PLAN_POLICIES.pro.yearlyPrice,
      scaleMonthlyPrice: PLAN_POLICIES.scale.monthlyPrice,
      scaleYearlyPrice: PLAN_POLICIES.scale.yearlyPrice,
    };
  },
});

export const findUserByStripeCustomerId = zQuery({
  args: { stripeCustomerId: z.string() },
  handler: async (ctx, args): Promise<{ _id: Id<'users'>; stripeCustomerId?: string } | null> => {
    const u = await ctx.db
      .query('users')
      .withIndex('by_stripe_customer_id', q => q.eq('stripeCustomerId', args.stripeCustomerId))
      .first();
    if (!u) return null;
    return { _id: u._id, stripeCustomerId: u.stripeCustomerId };
  },
});
