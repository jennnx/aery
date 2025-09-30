import { v } from 'convex/values';
import { internalAction } from '../_generated/server';
import { embedding as embeddingClient } from '../lib/ai';
import { embed } from 'ai';
import { internal } from '../_generated/api';

export const getResearchPack = internalAction({
  args: {
    businessSummary: v.string(),
  },
  handler: async (ctx, args): Promise<string | null> => {
    const { embedding } = await embed({
      model: embeddingClient.model('text-embedding-3-large'),
      value: args.businessSummary,
    });

    const researchPack = await ctx.vectorSearch(
      'researchPacks',
      'by_embedding',
      {
        vector: embedding,
        limit: 1,
      }
    );

    if (!researchPack[0]) {
      return null;
    }

    if (researchPack[0]._score < 0.45) {
      return null;
    }

    const pack = await ctx.runQuery(
      internal.researchPacks.queries.getResearchPackById,
      {
        id: researchPack[0]._id,
      }
    );

    if (!pack?.report) {
      return null;
    }

    const fullStr = `<This is an independent research report for the following market:>
${pack.market}

<Below is the research report:>
${pack.report}`;

    return fullStr;
  },
});
