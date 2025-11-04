import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { requireAuth } from './users/utils';
import { zQuery } from './utils/zod';

export const getUrl = zQuery({
  args: { storageId: z.union([zid('_storage'), z.null()]) },
  handler: async (ctx, args) => {
    if (!args.storageId) return null;
    await requireAuth(ctx);
    const url = await ctx.storage.getUrl(args.storageId);
    return url ?? null;
  },
});
