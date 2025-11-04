import { zid } from 'convex-helpers/server/zod';
import type { Doc } from '../_generated/dataModel';
import { zInternalQuery } from '../utils/zod';

export const getResearchPackById = zInternalQuery({
  args: {
    id: zid('researchPacks'),
  },
  handler: async (ctx, args): Promise<Doc<'researchPacks'> | null> => await ctx.db.get(args.id),
});
