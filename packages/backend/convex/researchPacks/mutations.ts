import { z } from 'zod';
import { zMutation } from '../utils/zod';

const ResearchPackSchema = z.object({
  market: z.string(),
  report: z.string(),
  embedding: z.array(z.number()),
});

export const bulkInsertResearchPacks = zMutation({
  args: {
    researchPacks: z.array(ResearchPackSchema),
  },
  handler: async (ctx, args): Promise<void> => {
    const researchPacks = args.researchPacks;
    for (const researchPack of researchPacks) {
      await ctx.db.insert('researchPacks', researchPack);
    }
  },
});
