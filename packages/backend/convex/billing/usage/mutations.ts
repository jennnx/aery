/**
 * Billing usage mutations
 *
 * Core mutation for recording usage events in the billing ledger.
 */

import { zInternalMutation } from '../../utils/zod';
import { NOMINAL_COSTS } from './config';
import { ConsumeArgsSchema } from './types';
import { shouldApplyWatermarkFreebie, shouldApplyWeeklyPreviewFreebie } from './utils';

/**
 * Record a usage event for billing purposes
 *
 * This is the core function for logging all chargeable actions.
 * Currently implements basic nominal cost application.
 *
 * ⚠️ SECURITY WARNING ⚠️
 * This is an INTERNAL mutation that accepts raw IDs without auth checks.
 * The CALLER is responsible for:
 * - Verifying the user is authenticated
 * - Validating the user owns the quiz/businessProfile
 * - Ensuring all resource IDs are valid and authorized
 * - Performing any business logic checks BEFORE calling this function
 *
 * DO NOT expose this to the client. DO NOT call without proper validation.
 *
 * TODO (Phase 3 implementation):
 * - Watermark freebies (100 lifetime per quiz)
 * - Weekly preview freebies (30 per PST week)
 */
export const consume = zInternalMutation({
  args: { event: ConsumeArgsSchema },
  handler: async (ctx, { event }) => {
    // Check for existing event with this idempotency key (idempotency)
    const existingEvent = await ctx.db
      .query('usageEvents')
      .withIndex('by_idempotency', q => q.eq('idempotencyKey', event.idempotencyKey))
      .first();

    // If event already exists, return the existing result (idempotency)
    if (existingEvent) {
      return {
        eventType: existingEvent.eventType,
        aiCredits: existingEvent.aiCredits,
        leads: existingEvent.leads,
        isFree: existingEvent.isFree,
      };
    }

    // Get nominal cost for this event type
    const nominal = NOMINAL_COSTS[event.eventType];

    // Determine final costs
    let aiCredits: number;
    let leads: number;
    let isFree: boolean;

    if (event.forceFree) {
      // forceFree override: zero out all costs
      aiCredits = 0;
      leads = 0;
      isFree = true;
    } else if (await shouldApplyWatermarkFreebie(ctx, event)) {
      // Watermark freebie: free lead when displayAeryLogo is ON and under 100 lifetime free leads
      aiCredits = 0;
      leads = 0;
      isFree = true;
    } else if (await shouldApplyWeeklyPreviewFreebie(ctx, event)) {
      // Weekly preview freebie: free preview when under 30 total previews this PST week
      aiCredits = 0;
      leads = 0;
      isFree = true;
    } else {
      // Apply nominal costs
      aiCredits = nominal.aiCredits;
      leads = nominal.leads;
      isFree = false;
    }

    // Insert usage event
    await ctx.db.insert('usageEvents', {
      userId: event.userId,
      businessProfileId: 'businessProfileId' in event ? event.businessProfileId : null,
      quizId: 'quizId' in event ? event.quizId : null,
      eventType: event.eventType,
      aiCredits,
      leads,
      isFree,
      idempotencyKey: event.idempotencyKey,
    });

    // Return applied costs
    return {
      eventType: event.eventType,
      aiCredits,
      leads,
      isFree,
    };
  },
});
