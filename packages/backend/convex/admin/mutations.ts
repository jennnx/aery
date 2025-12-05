/**
 * Admin Quiz Generation Mutations
 *
 * Internal mutations for managing admin generation jobs.
 */

import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import type { Id } from '../_generated/dataModel';
import { isAdminEmail } from '../users/permissions';
import { zInternalMutation, zMutation } from '../utils/zod';

/**
 * Create a new admin generation job (Public, Admin only).
 */
export const createAdminGenerationJob = zMutation({
  args: {
    businessUrl: z.string(),
    title: z.string(),
    description: z.string(),
    category: z.string(),
  },
  handler: async (ctx, args): Promise<Id<'adminGenerationJobs'>> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity?.email || !isAdminEmail(identity.email)) {
      throw new Error('Forbidden: Admin access required');
    }
    const userId = identity.subject;

    return await ctx.db.insert('adminGenerationJobs', {
      ...args,
      userId,
      status: 'researching',
      startedAt: Date.now(),
    });
  },
});

/**
 * Create a new admin generation job.
 */
export const createJob = zInternalMutation({
  args: {
    userId: z.string(),
    businessUrl: z.string(),
    title: z.string(),
    description: z.string(),
    category: z.string(),
  },
  handler: async (ctx, args): Promise<Id<'adminGenerationJobs'>> => {
    return await ctx.db.insert('adminGenerationJobs', {
      ...args,
      status: 'researching',
      startedAt: Date.now(),
    });
  },
});

/**
 * Update the status of an admin generation job.
 */
export const updateJobStatus = zInternalMutation({
  args: {
    jobId: zid('adminGenerationJobs'),
    status: z.enum(['researching', 'generating_questions', 'finalizing', 'completed', 'failed']),
    businessProfileId: zid('businessProfiles').optional(),
    quizId: zid('quizzes').optional(),
    error: z.string().optional(),
  },
  handler: async (ctx, args) => {
    const updates: Record<string, unknown> = { status: args.status };
    if (args.businessProfileId) updates.businessProfileId = args.businessProfileId;
    if (args.quizId) updates.quizId = args.quizId;
    if (args.error) updates.error = args.error;
    if (args.status === 'completed' || args.status === 'failed') {
      updates.completedAt = Date.now();
    }
    await ctx.db.patch(args.jobId, updates);
  },
});

/**
 * Create a business profile for admin flow (no auth context, takes userId as param).
 */
export const createBusinessProfile = zInternalMutation({
  args: {
    userId: z.string(),
    name: z.string(),
    websiteUrl: z.string(),
  },
  handler: async (ctx, args): Promise<Id<'businessProfiles'>> => {
    return await ctx.db.insert('businessProfiles', {
      userId: args.userId,
      name: args.name,
      websiteUrl: args.websiteUrl,
      isDeleted: false,
    });
  },
});
