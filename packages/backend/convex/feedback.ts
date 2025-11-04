import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { requireAuth } from './users/utils';
import { zMutation } from './utils/zod';

export const create = zMutation({
  args: {
    type: z.union([z.literal('bug'), z.literal('feature'), z.literal('other')]),
    message: z.string(),
    screenshotStorageId: z.union([zid('_storage'), z.null()]),
    // Non-blocking: if upload failed on client, surface to admin via this flag
    screenshotUploadFailed: z.boolean().optional(),
  },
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
