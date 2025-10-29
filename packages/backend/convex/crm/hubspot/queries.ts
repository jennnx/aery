import { zid } from 'convex-helpers/server/zod';
import { getTokensForProvider } from '../../oauth/queries';
import { zInternalQuery } from '../../utils/zod';

export const _internalShouldSyncLeadToHubspot = zInternalQuery({
  args: { leadId: zid('leads') },
  handler: async (ctx, { leadId }): Promise<boolean> => {
    const lead = await ctx.db.get(leadId);
    if (!lead) return false;

    const quiz = await ctx.db.get(lead.quizId);
    if (!quiz) return false;

    if (!quiz?.sync?.hubspot?.enabled) {
      return false;
    }

    const hasHubspotConnection = await getTokensForProvider(
      ctx,
      lead.businessProfileId,
      'hubspot',
      quiz.userId
    );

    if (!hasHubspotConnection) {
      return false;
    }

    return true;
  },
});
