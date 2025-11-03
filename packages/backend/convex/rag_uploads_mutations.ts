import { vEntryId } from '@convex-dev/rag';
import { v } from 'convex/values';
import { internalMutation } from './_generated/server';

export const _upsertKnowledgeDocForStorage = internalMutation({
  args: {
    storageId: v.id('_storage'),
    quizId: v.id('quizzes'),
    userWorkosId: v.string(),
    entryId: vEntryId,
    fileName: v.string(),
    contentType: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query('knowledgeDocs')
      .withIndex('by_storage_id', q => q.eq('storageId', args.storageId))
      .first();
    if (!existing) {
      await ctx.db.insert('knowledgeDocs', {
        storageId: args.storageId,
        quizId: args.quizId,
        userWorkosId: args.userWorkosId,
        entryId: args.entryId,
        fileName: args.fileName,
        contentType: args.contentType,
      });
    }
    return null;
  },
});
