'use node';

import { contentHashFromArrayBuffer } from '@convex-dev/rag';
import { zid } from 'convex-helpers/server/zod';
import mammoth from 'mammoth';
// Node-only parsers
import pdfParse from 'pdf-parse';
import WordExtractor from 'word-extractor';
import { z } from 'zod';
import { api, internal } from './_generated/api';
import { rag } from './lib/ai';
import { zAction } from './utils/zod';

async function arrayBufferToUtf8(buffer: ArrayBuffer): Promise<string> {
  return new TextDecoder('utf-8').decode(buffer);
}

export const ingestUploadedDocument = zAction({
  args: {
    quizId: zid('quizzes'),
    storageId: zid('_storage'),
    fileName: z.string(),
    mimeType: z.string().optional(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.runQuery(api.users.queries.me, {});
    if (!user) throw new Error('Unauthorized');

    const file = await ctx.storage.get(args.storageId);
    if (!file) {
      throw new Error('File not found');
    }

    const bytes = await file.arrayBuffer();
    const buf = Buffer.from(bytes);
    const mime = args.mimeType ?? 'application/octet-stream';

    let text = '';
    try {
      if (mime === 'application/pdf') {
        const result = await pdfParse(buf);
        text = result.text;
      } else if (
        mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ) {
        const result = await mammoth.extractRawText({ buffer: buf });
        text = result.value ?? '';
      } else if (mime === 'application/msword') {
        const extractor = new WordExtractor();
        const doc = await extractor.extract(buf);
        text = doc.getBody() ?? '';
      } else if (mime === 'text/markdown' || mime === 'text/plain') {
        text = await arrayBufferToUtf8(bytes);
      } else {
        // Fallback to UTF-8 decode for unknown text types
        text = await arrayBufferToUtf8(bytes);
      }
    } catch (_e) {
      // Parser failure: delete the file and surface error to client
      try {
        await ctx.storage.delete(args.storageId);
      } catch {}
      throw new Error('Failed to parse document');
    }

    if (text.trim().length === 0) {
      try {
        await ctx.storage.delete(args.storageId);
      } catch {}
      throw new Error('Document has no extractable text');
    }

    const namespace = `${user.subject}:${args.quizId}`;
    const key = `storage:${args.storageId}`;
    const contentHash = await contentHashFromArrayBuffer(bytes);

    let entryId: Awaited<ReturnType<typeof rag.add>>['entryId'] | undefined;
    try {
      const result = await rag.add(ctx, {
        namespace,
        key,
        title: args.fileName,
        text,
        contentHash,
        metadata: {
          storageId: args.storageId,
          quizId: args.quizId,
          fileName: args.fileName,
          contentType: args.mimeType ?? null,
          uploadedBy: user.subject,
        },
      });
      entryId = result.entryId;

      // Upsert mapping (idempotent by storageId) via internal mutation
      await ctx.runMutation(internal.rag_uploads_mutations._upsertKnowledgeDocForStorage, {
        storageId: args.storageId,
        quizId: args.quizId,
        userWorkosId: user.subject,
        entryId,
        fileName: args.fileName,
        contentType: args.mimeType ?? undefined,
      });

      return { entryId, status: result.status };
    } catch (_err) {
      // Clean up both RAG entry and storage on any failure
      try {
        // Need to delete RAG entry if it was created
        if (entryId) {
          await rag.delete(ctx, { entryId });
        }
      } catch {}
      try {
        await ctx.storage.delete(args.storageId);
      } catch {}
      throw new Error('Failed to process document');
    }
  },
});
