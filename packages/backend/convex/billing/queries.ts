import { z } from 'zod';
import type { Id } from '../_generated/dataModel';
import type { BillingInterval, PlanTier, SubscriptionStatus } from '../types';
import { requireAuth } from '../users/utils';
import { zQuery } from '../utils/zod';
import { PLAN_POLICIES } from './policies';

export const billingState = zQuery({
  args: {},
  handler: async (
    ctx
  ): Promise<{
    planTier: PlanTier | null;
    subscriptionStatus: SubscriptionStatus | null;
    billingInterval: BillingInterval | null;
  } | null> => {
    const user = await requireAuth(ctx);
    const userDoc = await ctx.db.get(user.convexUserId);
    if (!userDoc) return null;
    return {
      planTier: userDoc.planTier ?? null,
      subscriptionStatus: userDoc.subscriptionStatus ?? null,
      billingInterval: userDoc.billingInterval ?? null,
    };
  },
});

export const promotionalPricing = zQuery({
  args: {},
  handler: async (
    ctx
  ): Promise<{
    currentPlanTier: PlanTier | null;
    billingInterval: BillingInterval | null;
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
  handler: async (ctx, args): Promise<{ _id: Id<'users'>; stripeCustomerId: string } | null> => {
    const u = await ctx.db
      .query('users')
      .withIndex('by_stripe_customer_id', q => q.eq('stripeCustomerId', args.stripeCustomerId))
      .first();
    if (!u || !u.stripeCustomerId) return null;
    return { _id: u._id, stripeCustomerId: u.stripeCustomerId };
  },
});
