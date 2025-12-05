/**
 * Admin Quiz Generation Queries
 *
 * Queries for checking admin generation job status.
 */

import { zid } from 'convex-helpers/server/zod';
import { isAdminEmail } from '../users/permissions';
import { requireAuth } from '../users/utils';
import { zQuery } from '../utils/zod';

/**
 * Get a specific admin generation job by ID.
 * Only accessible by admin users.
 */
export const getJobStatus = zQuery({
  args: { jobId: zid('adminGenerationJobs') },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    if (!isAdminEmail(user.email)) {
      throw new Error('Forbidden: Admin access required');
    }
    return await ctx.db.get(args.jobId);
  },
});

/**
 * Get the most recent active admin generation job for the current user.
 * Returns null if no active job exists.
 */
export const getActiveJob = zQuery({
  args: {},
  handler: async ctx => {
    const user = await requireAuth(ctx);
    if (!isAdminEmail(user.email)) {
      throw new Error('Forbidden: Admin access required');
    }

    const job = await ctx.db
      .query('adminGenerationJobs')
      .withIndex('by_user', q => q.eq('userId', user.subject))
      .order('desc')
      .first();

    if (!job) return null;
    if (job.status === 'completed' || job.status === 'failed') return null;
    return job;
  },
});

/**
 * Get recent admin generation jobs for the current user.
 */
export const getRecentJobs = zQuery({
  args: {},
  handler: async ctx => {
    const user = await requireAuth(ctx);
    if (!isAdminEmail(user.email)) {
      throw new Error('Forbidden: Admin access required');
    }

    return await ctx.db
      .query('adminGenerationJobs')
      .withIndex('by_user', q => q.eq('userId', user.subject))
      .order('desc')
      .take(10);
  },
});
