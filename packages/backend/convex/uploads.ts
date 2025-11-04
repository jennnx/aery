import { zid } from 'convex-helpers/server/zod';
import { rag } from './lib/ai';
import { requireAuth } from './users/utils';
import { zMutation } from './utils/zod';

// Generate a one-time upload URL for Convex file storage.
// Client will POST the raw file bytes to this URL and receive a storageId.
export const generateUploadUrl = zMutation({
  args: {},
  handler: async (ctx): Promise<string> => {
    await requireAuth(ctx);
    const url = await ctx.storage.generateUploadUrl();
    return url;
  },
});

// Delete a file from Convex storage.
// Best-effort deletion - file may already be deleted or not exist.
export const deleteFile = zMutation({
  args: {
    storageId: zid('_storage'),
  },
  handler: async (ctx, args): Promise<null> => {
    await requireAuth(ctx);
    try {
      // If this storageId was ingested into RAG, delete the RAG entry and mapping first
      const mapping = await ctx.db
        .query('knowledgeDocs')
        .withIndex('by_storage_id', q => q.eq('storageId', args.storageId))
        .first();

      if (mapping) {
        try {
          await rag.delete(ctx, { entryId: mapping.entryId });
        } catch {}
        try {
          await ctx.db.delete(mapping._id);
        } catch {}
      }

      // Delete file from storage (best-effort)
      try {
        await ctx.storage.delete(args.storageId);
      } catch {}
    } catch {
      // swallow
    }
    return null;
  },
});
