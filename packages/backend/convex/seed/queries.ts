/**
 * Database queries for seeding test data
 *
 * CRITICAL: These queries are DEV-only and will throw in production.
 */

import { zid } from 'convex-helpers/server/zod';
import { env } from '../lib/env';
import { zInternalQuery } from '../utils/zod';

/**
 * Get a draft by ID
 */
export const getDraft = zInternalQuery({
  args: {
    draftId: zid('quizDrafts'),
  },
  handler: async (ctx, args) => {
    // DEV-only check
    if (!env.DEV) {
      throw new Error('Seed queries can only run in development environment');
    }

    return await ctx.db.get(args.draftId);
  },
});
