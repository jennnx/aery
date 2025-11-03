'use node';

import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { api } from '../../_generated/api';
import { rag } from '../../lib/ai';
import { zInternalAction } from '../../utils/zod';

const DEFAULT_LIMIT = 8;
const DEFAULT_MIN_SCORE = 0.4;
const DEFAULT_CONTEXT = { before: 1, after: 1 } as const;
const MAX_CHARS_PER_ENTRY = 2000;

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

    // Build grouped, ordered, truncated texts per entry
    const formatted = entries.map(entry => {
      const entryResults = results
        .filter(r => r.entryId === entry.entryId)
        .sort((a, b) => a.startOrder - b.startOrder);

      let text = entry.title ? `# ${entry.title}:\n\n` : '';
      let previousEnd: number | null = null;
      for (const range of entryResults) {
        if (previousEnd !== null && range.startOrder !== previousEnd) {
          text += '\n...\n\n';
        }
        text += range.content.map(c => c.text).join('\n');
        previousEnd = range.startOrder + range.content.length;
      }

      if (text.length > MAX_CHARS_PER_ENTRY) {
        text = `${text.slice(0, MAX_CHARS_PER_ENTRY)}…`;
      }

      const topScore = entryResults.reduce((m, r) => (r.score > m ? r.score : m), 0);
      return { entryId: entry.entryId, title: entry.title ?? null, text, topScore };
    });

    formatted.sort((a, b) => b.topScore - a.topScore);

    return {
      entries: formatted.map(({ entryId, title, text }) => ({ entryId, title, text })),
    };
  },
});
