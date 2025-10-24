/**
 * Billing usage queries
 *
 * Read the event-sourced usage ledger to provide usage information.
 */

import { zid } from 'convex-helpers/server/zod';
import { ensureQuizOwnedBy } from '../../users/ownership';
import { requireAuth } from '../../users/utils';
import { zInternalQuery, zQuery } from '../../utils/zod';
import { PLAN_POLICIES } from '../policies';
import { FREEBIES, NOMINAL_COSTS } from './config';
import { ConsumeArgsSchema, type PlanUsage } from './types';
import {
  getCurrentPeriod,
  getPstWeekRange,
  shouldApplyWatermarkFreebie,
  shouldApplyWeeklyPreviewFreebie,
} from './utils';

/**
 * Get current billing period usage for a user
 *
 * Sums all usage events within the current Stripe billing period
 * and returns totals with plan limits.
 */
export const getPlanUsage = zQuery({
  args: {},
  handler: async (ctx): Promise<PlanUsage> => {
    const me = await requireAuth(ctx);

    // Get user and billing period
    const { start: periodStart, end: periodEnd } = await getCurrentPeriod(ctx, me.workosUserId);

    // Get all events for this user
    const allUserEvents = await ctx.db
      .query('usageEvents')
      .withIndex('by_user', q => q.eq('userId', me.workosUserId))
      .collect();

    // Filter events within current period and sum usage
    let totalAiCredits = 0;
    let totalLeads = 0;

    for (const event of allUserEvents) {
      // Only count events within the current billing period
      if (event._creationTime >= periodStart && event._creationTime < periodEnd) {
        totalAiCredits += event.aiCredits;
        totalLeads += event.leads;
      }
    }

    // Get plan limits
    const planTier = me.planTier;

    if (!planTier) {
      throw new Error('User has no plan tier');
    }
    const limits = planTier ? PLAN_POLICIES[planTier] : null;
    if (!limits) {
      throw new Error('Invalid plan tier');
    }

    return {
      periodStart,
      periodEnd,
      aiCredits: {
        used: totalAiCredits,
        limit: limits.aiCreditQuota,
      },
      leads: {
        used: totalLeads,
        limit: limits.leadQuota,
      },
      planTier,
    };
  },
});

/**
 * Returns how many more free leads this quiz is eligible for.
 * Does NOT check whether the quiz's current active release shows the free watermark.
 */
export const getRemainingFreeLeadsForQuiz = zQuery({
  args: { quizId: zid('quizzes') },
  handler: async (ctx, { quizId }) => {
    const me = await requireAuth(ctx);
    const quiz = await ensureQuizOwnedBy(ctx, quizId, me.workosUserId);

    const freeRows = await ctx.db
      .query('usageEvents')
      .withIndex('by_quiz_and_type_and_free', q =>
        q.eq('quizId', quiz._id).eq('eventType', 'LEAD_CAPTURED').eq('isFree', true)
      )
      .collect();

    return Math.max(FREEBIES.WATERMARK_LIFETIME_FREE_LEADS - freeRows.length, 0);
  },
});

/**
 * Returns how many more free leads this quiz is eligible for.
 * Does NOT check whether the quiz's current active release shows the free watermark.
 */
export const getRemainingFreePreviewsForWeek = zQuery({
  args: {},
  handler: async ctx => {
    const me = await requireAuth(ctx);

    const { weekStart, weekEnd } = getPstWeekRange(Date.now());

    const freeRows = await ctx.db
      .query('usageEvents')
      .withIndex('by_user_and_type', q =>
        q
          .eq('userId', me.workosUserId)
          .eq('eventType', 'PREVIEW_RESULT')
          .gte('_creationTime', weekStart)
          .lt('_creationTime', weekEnd)
      )
      .collect();

    return Math.max(FREEBIES.WEEKLY_FREE_PREVIEWS - freeRows.length, 0);
  },
});

/**
 * Check if a usage event can be performed without exceeding plan limits
 *
 * This is an INTERNAL query that accepts raw IDs without auth checks.
 * The CALLER is responsible for auth and validation.
 *
 * Takes the exact same arguments as consume() and returns whether the
 * event can be performed, considering:
 * - Idempotency (duplicate keys always return canPerform: true)
 * - forceFree override (always return canPerform: true)
 * - Current usage within the billing period
 * - Freebie logic (watermark, weekly preview)
 * - Plan limits (AI credits, leads)
 *
 * @returns { canPerform: true } if event can proceed
 * @returns { canPerform: false, message: string } with user-friendly error if blocked
 */
export const canPerformUsageEvent = zInternalQuery({
  args: { event: ConsumeArgsSchema },
  handler: async (
    ctx,
    { event }
  ): Promise<{ canPerform: true } | { canPerform: false; message: string }> => {
    // 1. IDEMPOTENCY CHECK
    // If this idempotency key already exists, the event won't consume new resources
    const existingEvent = await ctx.db
      .query('usageEvents')
      .withIndex('by_idempotency', q => q.eq('idempotencyKey', event.idempotencyKey))
      .first();

    if (existingEvent) {
      return { canPerform: true };
    }

    // 2. FORCE FREE CHECK
    // forceFree events don't count against limits
    if (event.forceFree) {
      return { canPerform: true };
    }

    // 3. GET USER AND PLAN INFO
    const user = await ctx.db
      .query('users')
      .withIndex('by_workos_user_id', q => q.eq('workosUserId', event.userId))
      .first();

    if (!user?.planTier) {
      return {
        canPerform: false,
        message: 'Unable to verify your plan status. Please contact support.',
      };
    }

    const limits = PLAN_POLICIES[user.planTier];

    // 4. CALCULATE CURRENT USAGE
    // Use _creationTime index filtering to get events within billing period
    const { start: periodStart, end: periodEnd } = await getCurrentPeriod(ctx, event.userId);

    const eventsInPeriod = await ctx.db
      .query('usageEvents')
      .withIndex('by_user', q =>
        q
          .eq('userId', event.userId)
          .gte('_creationTime', periodStart)
          .lt('_creationTime', periodEnd)
      )
      .collect();

    let currentAiCredits = 0;
    let currentLeads = 0;

    for (const evt of eventsInPeriod) {
      currentAiCredits += evt.aiCredits;
      currentLeads += evt.leads;
    }

    // 5. CALCULATE WHAT THIS EVENT WOULD COST
    // Apply freebie logic to get actual cost
    const nominal = NOMINAL_COSTS[event.eventType];
    let proposedAiCredits: number;
    let proposedLeads: number;

    if (await shouldApplyWatermarkFreebie(ctx, event)) {
      proposedAiCredits = 0;
      proposedLeads = 0;
    } else if (await shouldApplyWeeklyPreviewFreebie(ctx, event)) {
      proposedAiCredits = 0;
      proposedLeads = 0;
    } else {
      proposedAiCredits = nominal.aiCredits;
      proposedLeads = nominal.leads;
    }

    // 6. CHECK LIMITS
    if (
      limits.aiCreditQuota !== null &&
      currentAiCredits + proposedAiCredits > limits.aiCreditQuota
    ) {
      return {
        canPerform: false,
        message: `You don't have enough AI credits. Your plan includes ${limits.aiCreditQuota} credits per month, and you've already used ${currentAiCredits}.`,
      };
    }

    if (limits.leadQuota !== null && currentLeads + proposedLeads > limits.leadQuota) {
      return {
        canPerform: false,
        message: `You've reached your monthly lead limit. Your plan includes ${limits.leadQuota} leads per month.`,
      };
    }

    // 7. SUCCESS
    return { canPerform: true };
  },
});
