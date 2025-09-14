import { query } from './_generated/server';
import { v } from 'convex/values';
import { requireAuth } from './users/utils';

export const getUrl = query({
  args: { storageId: v.union(v.id('_storage'), v.null()) },
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, args) => {
    if (!args.storageId) return null;
    await requireAuth(ctx);
    const url = await ctx.storage.getUrl(args.storageId);
    return url ?? null;
  },
});
