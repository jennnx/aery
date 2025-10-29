import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { zInternalMutation } from '../../utils/zod';

const HubspotLeadPayload = z.object({
  status: z.union([z.literal('ok'), z.literal('error'), z.literal('pending')]),
  contactId: z.string().optional(),
  companyId: z.string().nullable().optional(),
  lastSyncAt: z.number().optional(),
  lastError: z.string().optional(),
});

/**
 * Updates lead.sync.hubspot status after sync attempt.
 */
export const _updateHubspotSyncStatus = zInternalMutation({
  args: {
    leadId: zid('leads'),
    status: HubspotLeadPayload,
  },
  handler: async (ctx, { leadId, status }) => {
    const lead = await ctx.db.get(leadId);
    if (!lead) {
      throw new Error('Lead not found');
    }

    await ctx.db.patch(lead._id, {
      sync: {
        ...lead.sync,
        hubspot: status,
      },
    });
  },
});
