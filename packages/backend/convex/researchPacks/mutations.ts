import { v } from 'convex/values';
import { mutation } from '../_generated/server';

export const bulkInsertResearchPacks = mutation({
  args: {
    researchPacks: v.array(
      v.object({
        market: v.string(),
        report: v.string(),
        embedding: v.array(v.number()),
      })
    ),
  },
  handler: async (ctx, args) => {
    const researchPacks = args.researchPacks;
    for (const researchPack of researchPacks) {
      await ctx.db.insert('researchPacks', researchPack);
    }
  },
});
