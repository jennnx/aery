import { mutation } from './_generated/server';
import { v } from 'convex/values';
import { requireAuth } from './users/utils';

// Generate a one-time upload URL for Convex file storage.
// Client will POST the raw file bytes to this URL and receive a storageId.
export const generateUploadUrl = mutation({
  args: {},
  returns: v.string(),
  handler: async ctx => {
    await requireAuth(ctx);
    const url = await ctx.storage.generateUploadUrl();
    return url;
  },
});
