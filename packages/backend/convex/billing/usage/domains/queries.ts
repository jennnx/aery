/**
 * Domain-specific billing queries
 *
 * Public queries that check if users can perform specific domain actions
 * (e.g., create quiz, capture lead, etc.) based on their plan limits.
 */

import { api, internal } from '../../../_generated/api';
import { requireAuth } from '../../../users/utils';
import { zQuery } from '../../../utils/zod';
import { NOMINAL_COSTS } from '../config';

/**
 * Check if the current user can create a new quiz
 *
 * Public query that wraps canPerformUsageEvent with proper auth checks.
 * Used by the frontend to prevent showing the quiz creation UI when
 * the user has insufficient credits.
 *
 * @returns { canPerform: true } if user can create a quiz
 * @returns { canPerform: false, message: string } if user is blocked
 */
export const canUserCreateNewQuiz = zQuery({
  args: {},
  handler: async (ctx): Promise<{ canPerform: true } | { canPerform: false; message: string }> => {
    const me = await requireAuth(ctx);

    if (!me.activeBusinessProfileId) {
      return {
        canPerform: false,
        message: 'No active business profile. Please create a profile first.',
      };
    }

    // Generate a random idempotency key for this pre-flight check
    const idempotencyKey = crypto.randomUUID();

    // Call the internal query to check if the user can perform this action
    const result = await ctx.runQuery(internal.billing.usage.queries.canPerformUsageEvent, {
      event: {
        eventType: 'QUIZ_CREATE',
        userId: me.workosUserId,
        businessProfileId: me.activeBusinessProfileId,
        idempotencyKey,
      },
    });

    return result;
  },
});

/**
 * Check if the current user can create a new business profile
 *
 * Public query that wraps canPerformUsageEvent with proper auth checks.
 * Used by the frontend to prevent showing the profile creation UI when
 * the user has insufficient credits.
 *
 * @returns { canPerform: true } if user can create a profile
 * @returns { canPerform: false, message: string } if user is blocked
 */
export const canUserCreateNewProfile = zQuery({
  args: {},
  handler: async (ctx): Promise<{ canPerform: true } | { canPerform: false; message: string }> => {
    const me = await requireAuth(ctx);

    // Generate a random idempotency key for this pre-flight check
    const idempotencyKey = crypto.randomUUID();

    // Call the internal query to check if the user can perform this action
    const result = await ctx.runQuery(internal.billing.usage.queries.canPerformUsageEvent, {
      event: {
        eventType: 'PROFILE_CREATE',
        userId: me.workosUserId,
        idempotencyKey,
      },
    });

    return result;
  },
});

/**
 * Get preview usage status for the current user
 *
 * Returns comprehensive information about the user's preview generation
 * usage and whether they can generate a new preview result.
 *
 * @returns Object with canGenerate flag, remaining free previews, credit info, and formatted message
 */
export const getPreviewUsageStatus = zQuery({
  args: {},
  handler: async (ctx) => {
    // Verify authentication (throws if not authenticated)
    const _me = await requireAuth(ctx);

    // Get remaining free previews for this week
    const freePreviewsRemaining: number = await ctx.runQuery(
      api.billing.usage.queries.getRemainingFreePreviewsForWeek
    );

    // Get current plan usage to check available credits
    const planUsage = await ctx.runQuery(api.billing.usage.queries.getPlanUsage);

    // Get the cost of a preview from config
    const creditsRequired: number = NOMINAL_COSTS.PREVIEW_RESULT.aiCredits;

    // Calculate available credits
    const availableCredits: number =
      planUsage.aiCredits.limit === null
        ? Number.POSITIVE_INFINITY
        : planUsage.aiCredits.limit - planUsage.aiCredits.used;

    // Determine if user can generate
    const hasFreePreview: boolean = freePreviewsRemaining > 0;
    const hasEnoughCredits: boolean = availableCredits >= creditsRequired;
    const canGenerate: boolean = hasFreePreview || hasEnoughCredits;

    // Generate user-facing message
    const RESET_TIME_MESSAGE = 'Resets every Monday at 12:00 AM PST.';
    let message: string;
    if (freePreviewsRemaining > 0) {
      message = `You have ${freePreviewsRemaining} free quiz preview generation${freePreviewsRemaining === 1 ? '' : 's'} this week. ${RESET_TIME_MESSAGE}`;
    } else if (hasEnoughCredits) {
      message = `You have used all 30 free quiz preview generations this week. This generation will cost ${creditsRequired} credits. ${RESET_TIME_MESSAGE}`;
    } else {
      message = `You have used all 30 free quiz preview generations this week. You do not have enough credits to generate more. Please upgrade your plan to continue. ${RESET_TIME_MESSAGE}`;
    }

    return {
      canGenerate,
      freePreviewsRemaining,
      creditsRequired,
      availableCredits: availableCredits === Number.POSITIVE_INFINITY ? null : availableCredits,
      message,
    };
  },
});
