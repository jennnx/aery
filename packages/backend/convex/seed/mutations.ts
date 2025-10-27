/**
 * Database mutations for seeding test data
 *
 * CRITICAL: These mutations are DEV-only and will throw in production.
 * Each mutation inserts into exactly one table (single responsibility).
 */

import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { env } from '../lib/env';
import { zInternalMutation } from '../utils/zod';

/**
 * Arg schemas for seed mutations
 */
export const InsertBusinessProfileArgsSchema = z.object({
  workosUserId: z.string(),
  name: z.string(),
  websiteUrl: z.string(),
  research: z.string(),
  summary: z.string(),
});

export const InsertQuizArgsSchema = z.object({
  title: z.string(),
  purpose: z.string(),
  slug: z.string(),
  businessProfileId: zid('businessProfiles'),
  userId: z.string(),
});

export const InsertDraftArgsSchema = z.object({
  quizId: zid('quizzes'),
  payload: z.unknown(),
  userId: z.string(),
});

export const InsertReleaseArgsSchema = z.object({
  quizId: zid('quizzes'),
  version: z.number(),
  payload: z.unknown(),
  userId: z.string(),
});

export const InsertSubmissionArgsSchema = z.object({
  quizId: zid('quizzes'),
  releaseId: zid('quizReleases').nullable(),
  draftId: zid('quizDrafts').nullable(),
  source: z.enum(['hosted', 'preview']),
  answers: z.array(z.unknown()),
  markdownResult: z.string(),
});

export const InsertLeadArgsSchema = z.object({
  quizId: zid('quizzes'),
  businessProfileId: zid('businessProfiles'),
  releaseId: zid('quizReleases'),
  submissionId: zid('submissions'),
  pii: z.object({
    email: z.string().optional(),
    name: z.string().optional(),
    companyName: z.string().optional(),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    fullName: z.string().optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    other: z.string().optional(),
  }),
  leadScore: z.union([z.number(), z.string()]),
  notes: z.string().optional(),
});

export const InsertSessionArgsSchema = z.object({
  quizId: zid('quizzes'),
  releaseId: zid('quizReleases'),
  source: z.union([z.literal('hosted'), z.literal('embed')]),
  startedAt: z.number().optional(),
  completedAt: z.number().optional(),
  resultGenerationMs: z.number().optional(),
  utm: z
    .object({
      source: z.string().optional(),
      medium: z.string().optional(),
      campaign: z.string().optional(),
      content: z.string().optional(),
      term: z.string().optional(),
    })
    .optional(),
  referrer: z.string().optional(),
  embedHost: z.string().optional(),
  userAgent: z.string().optional(),
});

export const InsertImpressionArgsSchema = z.object({
  quizId: zid('quizzes'),
  deviceIdHash: z.string(),
});

/**
 * Inferred types from schemas
 */
export type InsertBusinessProfileArgs = z.infer<typeof InsertBusinessProfileArgsSchema>;
export type InsertQuizArgs = z.infer<typeof InsertQuizArgsSchema>;
export type InsertDraftArgs = z.infer<typeof InsertDraftArgsSchema>;
export type InsertReleaseArgs = z.infer<typeof InsertReleaseArgsSchema>;
export type InsertSubmissionArgs = z.infer<typeof InsertSubmissionArgsSchema>;
export type InsertLeadArgs = z.infer<typeof InsertLeadArgsSchema>;
export type InsertSessionArgs = z.infer<typeof InsertSessionArgsSchema>;
export type InsertImpressionArgs = z.infer<typeof InsertImpressionArgsSchema>;

/**
 * Insert a business profile
 * REQUIRES: User with workosUserId must already exist
 */
export const insertBusinessProfile = zInternalMutation({
  args: InsertBusinessProfileArgsSchema.shape,
  handler: async (ctx, args) => {
    // DEV-only check
    if (!env.DEV) {
      throw new Error('Seed mutations can only run in development environment');
    }

    // Verify user exists
    const user = await ctx.db
      .query('users')
      .withIndex('by_workos_user_id', q => q.eq('workosUserId', args.workosUserId))
      .unique();

    if (!user) {
      throw new Error(`User with workosUserId ${args.workosUserId} not found`);
    }

    // Insert business profile
    return await ctx.db.insert('businessProfiles', {
      userId: args.workosUserId,
      name: args.name,
      websiteUrl: args.websiteUrl,
      research: args.research,
      summary: args.summary,
      isDeleted: false,
    });
  },
});

/**
 * Insert a quiz
 */
export const insertQuiz = zInternalMutation({
  args: InsertQuizArgsSchema.shape,
  handler: async (ctx, args) => {
    // DEV-only check
    if (!env.DEV) {
      throw new Error('Seed mutations can only run in development environment');
    }

    // Insert quiz
    return await ctx.db.insert('quizzes', {
      title: args.title,
      purpose: args.purpose,
      slug: args.slug,
      businessProfileId: args.businessProfileId,
      userId: args.userId,
      activeReleaseId: null,
      creationJobId: null,
    });
  },
});

/**
 * Insert a quiz draft
 */
export const insertDraft = zInternalMutation({
  args: InsertDraftArgsSchema.shape,
  handler: async (ctx, args) => {
    // DEV-only check
    if (!env.DEV) {
      throw new Error('Seed mutations can only run in development environment');
    }

    // Insert draft
    return await ctx.db.insert('quizDrafts', {
      quizId: args.quizId,
      payload: args.payload,
      updatedAt: Date.now(),
      updatedBy: args.userId,
    });
  },
});

/**
 * Insert a quiz release and set it as active
 */
export const insertRelease = zInternalMutation({
  args: InsertReleaseArgsSchema.shape,
  handler: async (ctx, args) => {
    // DEV-only check
    if (!env.DEV) {
      throw new Error('Seed mutations can only run in development environment');
    }

    // Insert release
    const releaseId = await ctx.db.insert('quizReleases', {
      quizId: args.quizId,
      version: args.version,
      payload: args.payload,
      publishedAt: Date.now(),
      publishedBy: args.userId,
    });

    // Set as active release
    await ctx.db.patch(args.quizId, {
      activeReleaseId: releaseId,
    });

    return releaseId;
  },
});

/**
 * Insert a submission
 */
export const insertSubmission = zInternalMutation({
  args: InsertSubmissionArgsSchema.shape,
  handler: async (ctx, args) => {
    // DEV-only check
    if (!env.DEV) {
      throw new Error('Seed mutations can only run in development environment');
    }

    // Insert submission
    return await ctx.db.insert('submissions', {
      quizId: args.quizId,
      releaseId: args.releaseId,
      draftId: args.draftId,
      source: args.source,
      answers: args.answers,
      markdownResult: args.markdownResult,
    });
  },
});

/**
 * Insert a lead
 */
export const insertLead = zInternalMutation({
  args: InsertLeadArgsSchema.shape,
  handler: async (ctx, args) => {
    // DEV-only check
    if (!env.DEV) {
      throw new Error('Seed mutations can only run in development environment');
    }

    // Insert lead
    return await ctx.db.insert('leads', {
      quizId: args.quizId,
      businessProfileId: args.businessProfileId,
      releaseId: args.releaseId,
      submissionId: args.submissionId,
      pii: args.pii,
      leadScore: args.leadScore,
      notes: args.notes,
    });
  },
});

/**
 * Insert a quiz session (impression/start/complete record)
 */
export const insertSession = zInternalMutation({
  args: InsertSessionArgsSchema.shape,
  handler: async (ctx, args) => {
    // DEV-only check
    if (!env.DEV) {
      throw new Error('Seed mutations can only run in development environment');
    }

    return await ctx.db.insert('quizSessions', {
      quizId: args.quizId,
      releaseId: args.releaseId,
      source: args.source,
      startedAt: args.startedAt,
      completedAt: args.completedAt,
      resultGenerationMs: args.resultGenerationMs,
      utm: args.utm,
      referrer: args.referrer,
      embedHost: args.embedHost,
      userAgent: args.userAgent,
    });
  },
});

/**
 * Insert a quiz impression (first load per device)
 */
export const insertImpression = zInternalMutation({
  args: InsertImpressionArgsSchema.shape,
  handler: async (ctx, args) => {
    if (!env.DEV) {
      throw new Error('Seed mutations can only run in development environment');
    }
    return await ctx.db.insert('quizImpressions', {
      quizId: args.quizId,
      deviceIdHash: args.deviceIdHash,
    });
  },
});
