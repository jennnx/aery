'use node';

import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { api } from '../../_generated/api';
import { rag } from '../../lib/ai';
import { zInternalAction } from '../../utils/zod';
import {
  DEFAULT_CONTEXT,
  DEFAULT_LIMIT,
  DEFAULT_MIN_SCORE,
  formatKnowledgeSnippets,
} from './rag_context';

export const searchKnowledge = zInternalAction({
  args: {
    quizId: zid('quizzes'),
    query: z.string(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.runQuery(api.users.queries.me, {});
    if (!user) throw new Error('Unauthorized');

    const quizMeta = await ctx.runQuery(api.quizzes.queries.getQuizMeta, { quizId: args.quizId });
    if (!quizMeta) throw new Error('Unauthorized');

    const namespace = `${user.subject}:${args.quizId}`;

    const { results, entries } = await rag.search(ctx, {
      namespace,
      query: args.query,
      limit: DEFAULT_LIMIT,
      vectorScoreThreshold: DEFAULT_MIN_SCORE,
      chunkContext: DEFAULT_CONTEXT,
    });

    if (!entries || entries.length === 0) {
      return { entries: [] as Array<{ entryId: string; title: string | null; text: string }> };
    }

    const formatted = formatKnowledgeSnippets({ entries, results });

    return {
      entries: formatted.map(({ entryId, title, text }) => ({ entryId, title, text })),
    };
  },
});
