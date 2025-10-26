import { v } from 'convex/values';
import Stripe from 'stripe';
import { api, internal } from '../_generated/api';
import { type ActionCtx, action } from '../_generated/server';
import { env } from '../lib/env';

// Note: actions cannot use ctx.db directly. For user identity and DB access,
// use ctx.runQuery to call public/internal queries.

const stripe: Stripe = new Stripe(env.STRIPE_SECRET_KEY);

const appBaseUrl: string = env.CLIENT_ORIGIN;
const priceLaunchMonth: string = env.STRIPE_PRICE_LAUNCH_MONTH;
const priceLaunchYear: string = env.STRIPE_PRICE_LAUNCH_YEAR;
const priceProMonth: string = env.STRIPE_PRICE_PRO_MONTH;
const priceProYear: string = env.STRIPE_PRICE_PRO_YEAR;
const priceScaleMonth: string = env.STRIPE_PRICE_SCALE_MONTH;
const priceScaleYear: string = env.STRIPE_PRICE_SCALE_YEAR;
const proFiftyOffCoupon: string = env.PRO_FIFTY_OFF_COUPON;

// Use shared billing types to avoid divergence from schema
import type { PlanTier } from '../types';

function resolvePriceId(plan: PlanTier, interval: 'month' | 'year'): string {
  if (plan === 'launch' && interval === 'month' && priceLaunchMonth) return priceLaunchMonth;
  if (plan === 'launch' && interval === 'year' && priceLaunchYear) return priceLaunchYear;
  if (plan === 'pro' && interval === 'month' && priceProMonth) return priceProMonth;
  if (plan === 'pro' && interval === 'year' && priceProYear) return priceProYear;
  if (plan === 'scale' && interval === 'month' && priceScaleMonth) return priceScaleMonth;
  if (plan === 'scale' && interval === 'year' && priceScaleYear) return priceScaleYear;
  throw new Error(`Missing Stripe price id env for plan: ${plan} ${interval}`);
}

export const ensureStripeCustomer = action({
  args: {},
  returns: v.object({ customerId: v.string() }),
  handler: async (ctx: ActionCtx): Promise<{ customerId: string }> => {
    // Current user identity
    const me = await ctx.runQuery(api.users.queries.me, {});
    if (me?.stripeCustomerId) {
      return { customerId: me.stripeCustomerId };
    }

    const customer = await stripe.customers.create({
      email: me.email,
      name: `${me.first_name ?? ''} ${me.last_name ?? ''}`.trim() || undefined,
      metadata: {
        userId: me.workosUserId,
      },
    });

    await ctx.runMutation(internal.billing.mutations.setUserStripeCustomerId, {
      userId: me.convexUserId,
      stripeCustomerId: customer.id,
    });

    return { customerId: customer.id };
  },
});

export const createCheckoutSession = action({
  args: {
    plan: v.union(v.literal('launch'), v.literal('pro'), v.literal('scale')),
    interval: v.union(v.literal('month'), v.literal('year')),
    successUrl: v.optional(v.string()),
    cancelUrl: v.optional(v.string()),
  },
  returns: v.object({ url: v.string() }),
  handler: async (
    ctx: ActionCtx,
    args: {
      plan: 'launch' | 'pro' | 'scale';
      interval: 'month' | 'year';
      successUrl?: string;
      cancelUrl?: string;
    }
  ): Promise<{ url: string }> => {
    const plan: PlanTier = args.plan;
    const interval = args.interval;
    const me = await ctx.runQuery(api.users.queries.me, {});
    const { customerId } = await ctx.runAction(api.billing.actions.ensureStripeCustomer, {});

    const priceId = resolvePriceId(plan, interval);
    const successUrl = args.successUrl ?? `${appBaseUrl}/success?session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = args.cancelUrl ?? `${appBaseUrl}/settings/billing`;

    const idempotencyKey = `checkout:v2:${me.workosUserId}:${plan}:${interval}`;
    const session = await stripe.checkout.sessions.create(
      {
        mode: 'subscription',
        customer: customerId,
        client_reference_id: me.workosUserId,
        line_items: [
          {
            price: priceId,
            quantity: 1,
          },
        ],
        allow_promotion_codes: true,
        billing_address_collection: 'auto',
        automatic_tax: { enabled: true },
        customer_update: {
          address: 'auto',
          shipping: 'auto',
        },
        success_url: successUrl,
        cancel_url: cancelUrl,
        subscription_data: {
          trial_period_days: 14,
          metadata: {
            userId: me.workosUserId,
            planTier: plan,
          },
        },
        metadata: {
          userId: me.workosUserId,
          planTier: plan,
        },
      },
      { idempotencyKey }
    );

    if (!session.url) throw new Error('Stripe did not return a Checkout URL');
    return { url: session.url };
  },
});

function resolveUpgradePath(params: {
  intent: 'tier_upgrade' | 'interval_switch';
  currentTier: PlanTier | null | undefined;
  currentInterval: 'month' | 'year' | null | undefined;
}): { targetTier: PlanTier; targetInterval: 'month' | 'year'; coupon: string | null } | null {
  const { intent, currentTier, currentInterval } = params;

  if (!currentTier || !currentInterval) {
    return null;
  }

  if (intent === 'tier_upgrade') {
    // Only Launch users upgrade via promotional card
    if (currentTier === 'launch') {
      return {
        targetTier: 'pro',
        targetInterval: currentInterval,
        coupon: proFiftyOffCoupon,
      };
    }

    // Pro/Scale tier upgrades use settings page, not promotional card
    return null;
  }

  if (intent === 'interval_switch') {
    // Monthly users can switch to yearly
    if (currentInterval === 'month') {
      return {
        targetTier: currentTier,
        targetInterval: 'year',
        coupon: null,
      };
    }

    return null; // Already on yearly
  }

  return null;
}

export const createBillingPortalSession = action({
  args: {
    returnUrl: v.optional(v.string()),
    intent: v.optional(v.union(v.literal('tier_upgrade'), v.literal('interval_switch'))),
  },
  handler: async (
    ctx: ActionCtx,
    args: { returnUrl?: string; intent?: 'tier_upgrade' | 'interval_switch' }
  ): Promise<{ url: string }> => {
    const me = await ctx.runQuery(api.users.queries.me, {});
    if (!me) {
      throw new Error('User not authenticated. Please sign in and try again.');
    }

    const { customerId } = await ctx.runAction(api.billing.actions.ensureStripeCustomer, {});

    const returnUrl = args.returnUrl ?? `${appBaseUrl}/settings/billing`;

    if (!args.intent) {
      const portal = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: returnUrl,
      });
      return { url: portal.url };
    }

    if (!me.stripeSubscriptionId) {
      throw new Error(
        'No active subscription found. Please complete your subscription setup first.'
      );
    }

    let subscription: Stripe.Subscription;
    try {
      subscription = await stripe.subscriptions.retrieve(me.stripeSubscriptionId);
    } catch (error) {
      console.error('Failed to retrieve subscription:', {
        userId: me.convexUserId,
        subscriptionId: me.stripeSubscriptionId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw new Error('Unable to access your subscription. Please contact support.');
    }

    if (subscription.customer !== customerId) {
      console.error('Subscription ownership mismatch:', {
        userId: me.convexUserId,
        subscriptionCustomer: subscription.customer,
        userCustomer: customerId,
      });
      throw new Error('Subscription ownership mismatch. Please contact support.');
    }

    const validStatuses: Stripe.Subscription.Status[] = ['trialing', 'active'];
    if (!validStatuses.includes(subscription.status)) {
      throw new Error(
        `Cannot upgrade subscription in status: ${subscription.status}. Please resolve your subscription status first.`
      );
    }

    const items = subscription.items.data;
    if (items.length === 0) {
      throw new Error('Your subscription has no active items. Please contact support.');
    }
    if (items.length > 1) {
      throw new Error('Your subscription has multiple items. Please contact support.');
    }

    const item = items[0];
    if (!item || !item.id || !item.price || !item.price.id) {
      throw new Error('Your subscription structure is invalid. Please contact support.');
    }

    const subscriptionItemId = item.id;

    const upgradePath = resolveUpgradePath({
      intent: args.intent,
      currentTier: me.planTier,
      currentInterval: me.billingInterval,
    });

    if (!upgradePath) {
      throw new Error('No upgrade available for your current plan.');
    }

    const { targetTier, targetInterval, coupon } = upgradePath;

    let targetPriceId: string;
    try {
      targetPriceId = resolvePriceId(targetTier, targetInterval);
    } catch (error) {
      console.error('Failed to resolve price ID:', {
        targetTier,
        targetInterval,
        error: error instanceof Error ? error.message : String(error),
      });
      throw new Error('Unable to determine upgrade pricing. Please contact support.');
    }

    let portal: Stripe.BillingPortal.Session;
    try {
      portal = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: returnUrl,
        flow_data: {
          type: 'subscription_update_confirm',
          subscription_update_confirm: {
            subscription: me.stripeSubscriptionId,
            items: [
              {
                id: subscriptionItemId,
                price: targetPriceId,
                quantity: 1,
              },
            ],
            discounts: coupon ? [{ coupon }] : [],
          },
        },
      });
    } catch (error) {
      console.error('Failed to create portal session:', {
        userId: me.convexUserId,
        customerId,
        targetTier,
        targetInterval,
        coupon: coupon ? 'applied' : 'none',
        error: error instanceof Error ? error.message : String(error),
      });

      if (error instanceof Error && error.message.includes('coupon')) {
        throw new Error('Unable to apply promotional discount. Please contact support.');
      }
      throw new Error('Unable to start upgrade process. Please try again or contact support.');
    }

    return { url: portal.url };
  },
});

// Mutations/queries live in billing/mutations.ts and billing/queries.ts
