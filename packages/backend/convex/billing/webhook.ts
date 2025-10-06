'use node';
import Stripe from 'stripe';
import { internalAction } from '../_generated/server';
import type { ActionCtx } from '../_generated/server';
import { v } from 'convex/values';
import { internal, api } from '../_generated/api';

const stripeSecretKey: string | undefined = process.env.STRIPE_SECRET_KEY;
const webhookSecret: string | undefined = process.env.STRIPE_WEBHOOK_SECRET;
const stripeApiVersion: string | undefined = process.env.STRIPE_API_VERSION;
// Unified price ids to resolve plan tiers from subscription items
const priceLaunchMonth: string | undefined =
  process.env.STRIPE_PRICE_LAUNCH_MONTH;
const priceLaunchYear: string | undefined =
  process.env.STRIPE_PRICE_LAUNCH_YEAR;
const priceProMonth: string | undefined = process.env.STRIPE_PRICE_PRO_MONTH;
const priceProYear: string | undefined = process.env.STRIPE_PRICE_PRO_YEAR;
const priceScaleMonth: string | undefined =
  process.env.STRIPE_PRICE_SCALE_MONTH;
const priceScaleYear: string | undefined = process.env.STRIPE_PRICE_SCALE_YEAR;

type PlanTier = 'launch' | 'pro' | 'scale';
type SubscriptionStatus =
  | 'incomplete'
  | 'incomplete_expired'
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'unpaid';

function resolvePlanFromPriceId(priceId: string | null): PlanTier | null {
  if (!priceId) return null;
  if (priceId === priceLaunchMonth || priceId === priceLaunchYear)
    return 'launch';
  if (priceId === priceProMonth || priceId === priceProYear) return 'pro';
  if (priceId === priceScaleMonth || priceId === priceScaleYear) return 'scale';
  return null;
}

if (!stripeSecretKey) {
  console.warn('STRIPE_SECRET_KEY not set; webhook handler will reject events');
}
const stripe: Stripe = new Stripe(stripeSecretKey ?? 'sk_placeholder', {
  apiVersion: stripeApiVersion as Stripe.LatestApiVersion | undefined,
});

export const handle = internalAction({
  args: {
    payload: v.bytes(),
    signature: v.string(),
  },
  returns: v.null(),
  handler: async (
    ctx: ActionCtx,
    args: { payload: ArrayBuffer; signature: string }
  ): Promise<null> => {
    if (!webhookSecret) {
      throw new Error('Webhook secret not set');
    }

    if (!stripeSecretKey) {
      throw new Error('Stripe not configured');
    }
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(
        Buffer.from(args.payload),
        args.signature,
        webhookSecret
      );
    } catch {
      throw new Error('Invalid signature');
    }

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const subscriptionId = session.subscription as string | null;
        const customerId = session.customer as string | null;
        const planFromMetadata =
          (session.metadata?.planTier as
            | 'launch'
            | 'pro'
            | 'scale'
            | undefined) ?? null;
        if (subscriptionId && customerId) {
          const user = await ctx.runQuery(
            api.billing.queries.findUserByStripeCustomerId,
            { stripeCustomerId: customerId }
          );
          if (user) {
            let sub: Stripe.Subscription | null = null;
            try {
              sub = await stripe.subscriptions.retrieve(subscriptionId);
            } catch (error) {
              console.error(
                `Failed to retrieve subscription ${subscriptionId}:`,
                error
              );
              // Cannot proceed without subscription details
              return null;
            }
            const priceId = sub.items.data[0]?.price?.id ?? null;
            const planFromPrice: PlanTier | null =
              resolvePlanFromPriceId(priceId);
            const interval =
              (sub.items.data[0]?.price?.recurring?.interval as
                | 'month'
                | 'year'
                | undefined) ?? 'month';
            const currentPeriodStart = sub.current_period_start * 1000;
            const currentPeriodEnd = sub.current_period_end * 1000;
            const cancelAtPeriodEnd = Boolean(sub.cancel_at_period_end);
            await ctx.runMutation(
              internal.billing.mutations.setSubscriptionState,
              {
                userId: user._id,
                stripeSubscriptionId: sub.id,
                status: sub.status as SubscriptionStatus,
                planTier: (planFromMetadata ??
                  planFromPrice ??
                  'pro') as PlanTier,
                billingInterval: interval,
                currentPeriodStart,
                currentPeriodEnd,
                cancelAtPeriodEnd,
              }
            );
          }
        }
        break;
      }
      case 'customer.subscription.updated':
      case 'customer.subscription.created':
      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        const customerId = sub.customer as string;
        const user = await ctx.runQuery(
          api.billing.queries.findUserByStripeCustomerId,
          { stripeCustomerId: customerId }
        );
        if (user) {
          const currentPeriodStart = sub.current_period_start * 1000;
          const currentPeriodEnd = sub.current_period_end * 1000;
          const cancelAtPeriodEnd = Boolean(sub.cancel_at_period_end);
          // Derive plan from the first line item price id when possible
          const priceId = sub.items.data[0]?.price?.id ?? null;
          const planFromPrice: PlanTier | null =
            resolvePlanFromPriceId(priceId);
          const interval =
            (sub.items.data[0]?.price?.recurring?.interval as
              | 'month'
              | 'year'
              | undefined) ?? 'month';
          await ctx.runMutation(
            internal.billing.mutations.setSubscriptionState,
            {
              userId: user._id,
              stripeSubscriptionId: sub.id,
              status: sub.status as SubscriptionStatus,
              planTier: (planFromPrice ?? 'pro') as PlanTier,
              billingInterval: interval,
              currentPeriodStart,
              currentPeriodEnd,
              cancelAtPeriodEnd,
            }
          );
        }
        break;
      }
      default:
        break;
    }
    return null;
  },
});
