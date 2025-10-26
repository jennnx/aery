/**
 * Domain-specific billing queries
 *
 * Public queries that check if users can perform specific domain actions
 * (e.g., create quiz, capture lead, etc.) based on their plan limits.
 */

import { internal } from '../../../_generated/api';
import { requireAuth } from '../../../users/utils';
import { zQuery } from '../../../utils/zod';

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
