/**
 * Marketing Material Mutations
 *
 * Internal mutations supporting the marketing quiz generation flow.
 * These bypass normal auth and billing flows since they're for demo purposes.
 */

import {
  createDefaultConfig,
  createDefaultQuizDraft,
  createDefaultResultsDraft,
  type QuizDraftPayload,
  QuizDraftPayloadSchema,
} from '@aery/types';
import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import type { Id } from '../_generated/dataModel';
import { zInternalMutation, zInternalQuery } from '../utils/zod';

/**
 * Create a marketing quiz without normal auth checks.
 *
 * This is used by the marketing generation action to create demo quizzes.
 * Unlike the normal createMinimalQuiz, this:
 * - Doesn't require auth context (takes userId as parameter)
 * - Doesn't mark user as onboarded
 * - Doesn't consume credits
 *
 * @returns Quiz ID
 */
export const _createMarketingQuiz = zInternalMutation({
  args: {
    businessProfileId: zid('businessProfiles'),
    userId: z.string(),
    title: z.string(),
    purpose: z.string(),
  },
  returns: zid('quizzes'),
  handler: async (ctx, args) => {
    // Generate unique slug from title
    const baseSlug = args.title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .replace(/--+/g, '-');

    let slugCandidate = baseSlug || 'quiz';

    // Ensure uniqueness by probing the by_slug index
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const existing = await ctx.db
        .query('quizzes')
        .withIndex('by_slug', q => q.eq('slug', slugCandidate))
        .unique();

      if (!existing) break;

      const suffix = Math.random().toString(36).slice(2, 6);
      slugCandidate = `${baseSlug}-${suffix}`;
    }

    // Create quiz
    const quizId: Id<'quizzes'> = await ctx.db.insert('quizzes', {
      title: args.title.trim(),
      purpose: args.purpose.trim(),
      businessProfileId: args.businessProfileId,
      userId: args.userId,
      slug: slugCandidate,
      activeReleaseId: null,
      creationJobId: null,
      isDeleted: false,
    });

    // Create default draft
    const parsed = QuizDraftPayloadSchema.parse(createDefaultQuizDraft());
    await ctx.db.insert('quizDrafts', {
      quizId,
      updatedAt: Date.now(),
      updatedBy: args.userId,
      payload: parsed,
    });

    return quizId;
  },
});

/**
 * Finalize marketing quiz generation without consuming credits.
 *
 * This is identical to finalizeQuizGeneration but skips:
 * - Credit consumption
 * - Onboarding checks
 *
 * @returns null on success
 */
export const _finalizeMarketingQuiz = zInternalMutation({
  args: {
    userId: z.string(),
    quizId: zid('quizzes'),
    questions: z.array(z.unknown()),
    welcome: z.unknown(),
    outputInstructions: z.string().optional(),
    links: z.array(
      z.object({
        id: z.string(),
        url: z.string(),
        description: z.string(),
      })
    ),
  },
  returns: z.null(),
  handler: async (ctx, args) => {
    // Verify quiz exists and get its data
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz) {
      throw new Error('Quiz not found');
    }

    // Verify quiz belongs to user
    if (quiz.userId !== args.userId) {
      throw new Error('Unauthorized: Quiz does not belong to user');
    }

    // Get existing draft
    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    if (!draft) {
      throw new Error('Draft not found');
    }

    // Start with existing draft payload or default
    const basePayload: QuizDraftPayload =
      (draft.payload as QuizDraftPayload) ?? createDefaultQuizDraft();

    // Require core pieces
    const inputQuestions = Array.isArray(args.questions) ? args.questions : [];
    if (inputQuestions.length === 0) throw new Error('No questions generated');
    if (!args.welcome) throw new Error('No welcome screen generated');

    // Build the payload using proper types, merging with existing config
    // Note: We cast questions/welcome to satisfy TypeScript; zod will validate them
    const nextPayload = {
      ...basePayload,
      Q: inputQuestions as QuizDraftPayload['Q'],
      C: {
        ...createDefaultConfig(),
        ...basePayload.C,
        welcome: args.welcome as QuizDraftPayload['C']['welcome'],
      },
      results: {
        ...createDefaultResultsDraft(),
        ...basePayload.results,
        ...(args.outputInstructions && args.outputInstructions.trim().length > 0
          ? { outputInstructions: args.outputInstructions.trim() }
          : {}),
        links: args.links,
      },
    } satisfies QuizDraftPayload;

    const parsed = QuizDraftPayloadSchema.parse(nextPayload);

    // Update the draft
    await ctx.db.patch(draft._id, {
      payload: parsed,
      updatedAt: Date.now(),
      updatedBy: quiz.userId,
    });

    // Note: Intentionally skip credit consumption for marketing quizzes

    return null;
  },
});

/**
 * Get draft for marketing quiz (internal, no auth checks).
 */
export const _getMarketingDraft = zInternalQuery({
  args: { quizId: zid('quizzes') },
  returns: z.union([
    z.object({
      draftId: zid('quizDrafts'),
      payload: z.unknown(),
      updatedAt: z.number(),
    }),
    z.null(),
  ]),
  handler: async (ctx, args) => {
    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    if (!draft) return null;

    const payload = QuizDraftPayloadSchema.parse(draft.payload);

    return {
      draftId: draft._id,
      payload,
      updatedAt: draft.updatedAt,
    };
  },
});

/**
 * Get quiz by ID (internal, no auth checks).
 */
export const _getMarketingQuiz = zInternalQuery({
  args: { quizId: zid('quizzes') },
  returns: z.union([
    z.object({
      slug: z.string(),
      title: z.string(),
      purpose: z.string(),
    }),
    z.null(),
  ]),
  handler: async (ctx, args) => {
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz) return null;

    return {
      slug: quiz.slug,
      title: quiz.title,
      purpose: quiz.purpose,
    };
  },
});
