import { zid } from 'convex-helpers/server/zod';
import { internal } from '../_generated/api';
import { zInternalAction } from '../utils/zod';
import { syncLeadToHubspot } from './hubspot/api';

/**
 * Main CRM sync orchestrator.
 * Scheduled from runtime/mutations.ts after lead insert.
 *
 * TODO: Implement actual sync logic with OAuth providers.
 */
export const _internalSyncLead = zInternalAction({
  args: { leadId: zid('leads') },
  handler: async (ctx, { leadId }) => {
    // Load context
    const context = await ctx.runQuery(internal.crm.queries._internalGetLeadSyncContext, {
      leadId,
    });

    const shouldSyncToHubspot = await ctx.runQuery(
      internal.crm.hubspot.queries._internalShouldSyncLeadToHubspot,
      {
        leadId,
      }
    );

    if (shouldSyncToHubspot) {
      await syncLeadToHubspot(ctx, context);
    }

    return { success: true };
  },
});
