import { mutation } from './_generated/server';
import { v } from 'convex/values';
import { requireAuth } from './users/utils';

export const create = mutation({
  args: {
    type: v.union(v.literal('bug'), v.literal('feature'), v.literal('other')),
    message: v.string(),
    screenshotStorageId: v.union(v.id('_storage'), v.null()),
    // Non-blocking: if upload failed on client, surface to admin via this flag
    screenshotUploadFailed: v.optional(v.boolean()),
  },
  returns: v.id('feedbacks'),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const id = await ctx.db.insert('feedbacks', {
      userId: user.workosUserId,
      type: args.type,
      message: args.message.slice(0, 1000),
      screenshotStorageId: args.screenshotStorageId,
      screenshotUploadFailed: Boolean(args.screenshotUploadFailed),
      status: 'new',
      createdAt: Date.now(),
    });
    return id;
  },
});

