import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { zInternalMutation } from '../../utils/zod';

const PipedriveLeadPayload = z.object({
  status: z.union([z.literal('ok'), z.literal('error'), z.literal('pending')]),
  personId: z.string().optional(),
  organizationId: z.union([z.string(), z.null()]).optional(),
  lastSyncAt: z.number().optional(),
  lastError: z.string().optional(),
});

/**
 * Updates lead.sync.pipedrive status after sync attempt.
 */
export const _updatePipedriveSyncStatus = zInternalMutation({
  args: {
    leadId: zid('leads'),
    status: PipedriveLeadPayload,
  },
  handler: async (ctx, { leadId, status }) => {
    const lead = await ctx.db.get(leadId);
    if (!lead) {
      throw new Error('Lead not found');
    }

    await ctx.db.patch(lead._id, {
      sync: {
        ...lead.sync,
        pipedrive: status,
      },
    });
  },
});
