import { v } from 'convex/values';
import { internalQuery } from '../_generated/server';

export const getResearchPackById = internalQuery({
  args: {
    id: v.id('researchPacks'),
  },
  handler: async (ctx, args) => await ctx.db.get(args.id),
});
