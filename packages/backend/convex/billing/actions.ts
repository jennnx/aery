'use node';
import { v } from 'convex/values';
import Stripe from 'stripe';
import { api, internal } from '../_generated/api';
import type { ActionCtx } from '../_generated/server';
import { action } from '../_generated/server';

// Note: actions cannot use ctx.db directly. For user identity and DB access,
// use ctx.runQuery to call public/internal queries.

const stripeSecretKey: string | undefined = process.env.STRIPE_SECRET_KEY;
const stripeApiVersion: string | undefined = process.env.STRIPE_API_VERSION;

const stripe: Stripe = new Stripe(stripeSecretKey ?? 'sk_placeholder', {
  apiVersion: stripeApiVersion as Stripe.LatestApiVersion | undefined,
});

const appBaseUrl: string = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const priceLaunchMonth: string | undefined =
  process.env.STRIPE_PRICE_LAUNCH_MONTH;
const priceLaunchYear: string | undefined =
  process.env.STRIPE_PRICE_LAUNCH_YEAR;
const priceProMonth: string | undefined = process.env.STRIPE_PRICE_PRO_MONTH;
const priceProYear: string | undefined = process.env.STRIPE_PRICE_PRO_YEAR;
const priceScaleMonth: string | undefined =
  process.env.STRIPE_PRICE_SCALE_MONTH;
const priceScaleYear: string | undefined = process.env.STRIPE_PRICE_SCALE_YEAR;
const proFiftyOffCoupon: string | undefined = process.env.PRO_FIFTY_OFF_COUPON;

// Use shared billing types to avoid divergence from schema
import type { PlanTier } from '../types';

function resolvePriceId(plan: PlanTier, interval: 'month' | 'year'): string {
  if (plan === 'launch' && interval === 'month' && priceLaunchMonth)
    return priceLaunchMonth;
  if (plan === 'launch' && interval === 'year' && priceLaunchYear)
    return priceLaunchYear;
  if (plan === 'pro' && interval === 'month' && priceProMonth)
    return priceProMonth;
  if (plan === 'pro' && interval === 'year' && priceProYear)
    return priceProYear;
  if (plan === 'scale' && interval === 'month' && priceScaleMonth)
    return priceScaleMonth;
  if (plan === 'scale' && interval === 'year' && priceScaleYear)
    return priceScaleYear;
  throw new Error(`Missing Stripe price id env for plan: ${plan} ${interval}`);
}

export const ensureStripeCustomer = action({
  args: {},
  returns: v.object({ customerId: v.string() }),
  handler: async (ctx: ActionCtx): Promise<{ customerId: string }> => {
    if (!stripeSecretKey) throw new Error('STRIPE_SECRET_KEY not set');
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
    if (!stripeSecretKey) throw new Error('STRIPE_SECRET_KEY not set');

    const plan: PlanTier = args.plan;
    const interval = args.interval;
    const me = await ctx.runQuery(api.users.queries.me, {});
    // Ensure customer exists
    const existing = me?.stripeCustomerId as string | undefined;
    let customerId = existing;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: me.email,
        name:
          `${me.first_name ?? ''} ${me.last_name ?? ''}`.trim() || undefined,
        metadata: {
          userId: me.workosUserId,
        },
      });
      await ctx.runMutation(
        internal.billing.mutations.setUserStripeCustomerId,
        {
          userId: me.convexUserId,
          stripeCustomerId: customer.id,
        }
      );
      customerId = customer.id;
    }

    const priceId = resolvePriceId(plan, interval);
    const successUrl =
      args.successUrl ??
      `${appBaseUrl}/success?session_id={CHECKOUT_SESSION_ID}`;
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

export const createProUpgradeCheckoutSession = action({
  args: {
    successUrl: v.optional(v.string()),
    cancelUrl: v.optional(v.string()),
  },
  returns: v.object({ url: v.string() }),
  handler: async (
    ctx: ActionCtx,
    args: {
      successUrl?: string;
      cancelUrl?: string;
    }
  ): Promise<{ url: string }> => {
    if (!stripeSecretKey) throw new Error('STRIPE_SECRET_KEY not set');
    if (!proFiftyOffCoupon) throw new Error('PRO_FIFTY_OFF_COUPON env not set');

    const plan: PlanTier = 'pro';
    const me = await ctx.runQuery(api.users.queries.me, {});

    // Require existing customer ID
    const customerId = me?.stripeCustomerId;
    if (!customerId) {
      throw new Error(
        'User must have an existing Stripe customer ID to upgrade'
      );
    }

    // Use user's current billing interval from database
    const interval: 'month' | 'year' = me?.billingInterval ?? 'month';

    const priceId = resolvePriceId(plan, interval);
    const successUrl =
      args.successUrl ??
      `${appBaseUrl}/success?session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = args.cancelUrl ?? `${appBaseUrl}/settings/billing`;

    const idempotencyKey = `checkout:v2:promo:${me.workosUserId}:${plan}:${interval}`;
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
        discounts: [
          {
            coupon: proFiftyOffCoupon,
          },
        ],
        billing_address_collection: 'auto',
        automatic_tax: { enabled: true },
        customer_update: {
          address: 'auto',
          shipping: 'auto',
        },
        success_url: successUrl,
        cancel_url: cancelUrl,
        subscription_data: {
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

export const createUpgradeCheckoutSession = action({
  args: {
    plan: v.union(v.literal('launch'), v.literal('pro'), v.literal('scale')),
    successUrl: v.optional(v.string()),
    cancelUrl: v.optional(v.string()),
  },
  returns: v.object({ url: v.string() }),
  handler: async (
    ctx: ActionCtx,
    args: {
      plan: 'launch' | 'pro' | 'scale';
      successUrl?: string;
      cancelUrl?: string;
    }
  ): Promise<{ url: string }> => {
    if (!stripeSecretKey) throw new Error('STRIPE_SECRET_KEY not set');

    const plan: PlanTier = args.plan;
    const me = await ctx.runQuery(api.users.queries.me, {});

    // Require existing customer ID since this is an upgrade
    const customerId = me?.stripeCustomerId;
    if (!customerId) {
      throw new Error(
        'User must have an existing Stripe customer ID to upgrade'
      );
    }

    // Use user's current billing interval from database
    const interval: 'month' | 'year' = me?.billingInterval ?? 'month';

    const priceId = resolvePriceId(plan, interval);
    const successUrl =
      args.successUrl ??
      `${appBaseUrl}/success?session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = args.cancelUrl ?? `${appBaseUrl}/settings/billing`;

    const idempotencyKey = `checkout:v2:upgrade:${me.workosUserId}:${plan}:${interval}`;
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

export const createBillingPortalSession = action({
  args: {
    returnUrl: v.optional(v.string()),
  },
  returns: v.object({ url: v.string() }),
  handler: async (
    ctx: ActionCtx,
    args: { returnUrl?: string }
  ): Promise<{ url: string }> => {
    if (!stripeSecretKey) throw new Error('STRIPE_SECRET_KEY not set');
    const me = await ctx.runQuery(api.users.queries.me, {});
    const existing = me?.stripeCustomerId as string | undefined;
    let customerId = existing;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: me.email,
        name:
          `${me.first_name ?? ''} ${me.last_name ?? ''}`.trim() || undefined,
        metadata: { userId: me.workosUserId },
      });
      await ctx.runMutation(
        internal.billing.mutations.setUserStripeCustomerId,
        {
          userId: me.convexUserId,
          stripeCustomerId: customer.id,
        }
      );
      customerId = customer.id;
    }
    const returnUrl = args.returnUrl ?? `${appBaseUrl}/settings/billing`;

    const portal = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });
    return { url: portal.url };
  },
});

// Mutations/queries live in billing/mutations.ts and billing/queries.ts
