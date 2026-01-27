import {
  createDefaultQuizDraft,
  createDefaultResultsDraft,
  QuizDraftPayloadSchema,
  validateReleasePayload,
} from '@aery/types';
import { zid } from 'convex-helpers/server/zod';
import stringify from 'fast-json-stable-stringify';
import { z } from 'zod';
import { api, internal } from '../_generated/api';
import type { Id } from '../_generated/dataModel';
import { ensureQuizOwnedBy, getOwnedQuizOrNull } from '../users/ownership';
import { requireAuth } from '../users/utils';
import { zInternalMutation, zMutation } from '../utils/zod';
import { buildNoIdeaPrompt, buildYesIdeaPrompt } from './prompts';

// Upsert the single draft for a quiz (autosave target)
export const upsertDraft = zMutation({
  args: {
    quizId: zid('quizzes'),
    payload: z.unknown(),
  },
  returns: z.union([
    z.object({
      ok: z.literal(true),
      draftId: zid('quizDrafts'),
      updatedAt: z.number(),
    }),
    z.object({
      ok: z.literal(false),
      code: z.string(),
      message: z.string().optional(),
      errors: z.array(z.string()).optional(),
      issues: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
    }),
  ]),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    if (!(await getOwnedQuizOrNull(ctx, args.quizId, user.workosUserId))) {
      return { ok: false as const, code: 'UNAUTHORIZED', message: 'Not found' };
    }
    const parsed = QuizDraftPayloadSchema.safeParse(args.payload);
    if (!parsed.success) {
      const errors = parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`);
      const issues = parsed.error.issues.map(i => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      return { ok: false as const, code: 'VALIDATION_ERROR', errors, issues };
    }

    const updatedAt = Date.now();

    // Enforce one-draft-per-quiz policy via index + unique() guard
    const existing = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    if (existing) {
      // If payload is unchanged, do not bump updatedAt (avoid publish race with autosave)
      const prevCanonical = stringify(existing.payload);
      const nextCanonical = stringify(parsed.data);
      if (prevCanonical === nextCanonical) {
        return {
          ok: true as const,
          draftId: existing._id,
          updatedAt: existing.updatedAt,
        };
      }
      await ctx.db.patch(existing._id, {
        payload: parsed.data,
        updatedAt,
        updatedBy: user.workosUserId,
      });
      return { ok: true as const, draftId: existing._id, updatedAt };
    }

    const draftId = await ctx.db.insert('quizDrafts', {
      quizId: args.quizId,
      updatedAt,
      updatedBy: user.workosUserId,
      payload: parsed.data,
    });
    return { ok: true as const, draftId, updatedAt };
  },
});

// Create a brand new minimal quiz and its blank draft; return the quiz id
export const createMinimalQuiz = zMutation({
  args: {
    businessProfileId: zid('businessProfiles'),
    title: z.string(),
    purpose: z.string(),
    markUserOnboarded: z.boolean().optional(),
  },
  returns: zid('quizzes'),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    // Create a unique slug for hosted runtime from the title
    const baseSlug = args.title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .replace(/--+/g, '-');

    let slugCandidate = baseSlug || 'quiz';
    // Ensure uniqueness by probing the by_slug index; add short suffix on conflict
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const existing = await ctx.db
        .query('quizzes')
        .withIndex('by_slug', q => q.eq('slug', slugCandidate))
        .unique();
      if (!existing) break;
      const suffix = Math.random().toString(36).slice(2, 6);
      slugCandidate = `${baseSlug}-${suffix}`;
    }

    const quizId = await ctx.db.insert('quizzes', {
      title: args.title.trim(),
      purpose: args.purpose.trim(),
      businessProfileId: args.businessProfileId,
      userId: user.workosUserId,
      slug: slugCandidate,
      activeReleaseId: null,
      creationJobId: null,
      isDeleted: false,
    });

    // Validate the draft shape with the shared schema
    const parsed = QuizDraftPayloadSchema.parse(createDefaultQuizDraft());
    await ctx.db.insert('quizDrafts', {
      quizId,
      updatedAt: Date.now(),
      updatedBy: user.workosUserId,
      payload: parsed,
    });

    const shouldMarkOnboarded = args.markUserOnboarded !== false;
    if (shouldMarkOnboarded) {
      await ctx.db.patch(user.convexUserId, { isOnboarded: true });
    }
    return quizId;
  },
});

// Unified mutation to begin quiz creation from either flow.
// Accepts a discriminated union and composes a single prompt string for the action.
export const beginQuizCreation = zMutation({
  args: {
    businessProfileId: zid('businessProfiles'),
    input: z.union([
      z.object({
        kind: z.literal('noIdea'),
        idea: z.object({
          ideaName: z.string(),
          ideaOneLiner: z.string(),
          ideaFullDescription: z.string(),
          ideaSupportingStat: z.string(),
          ideaSlot: z.union([z.literal('best'), z.literal('runner_up'), z.literal('creative')]),
          userRequests: z.string().optional(),
        }),
      }),
      z.object({
        kind: z.literal('yesIdea'),
        details: z.object({
          title: z.string(),
          purpose: z.string(),
          fullDescription: z.string(),
          userRequests: z.string(),
        }),
      }),
    ]),
  },
  handler: async (ctx, args): Promise<{ quizId: Id<'quizzes'> }> => {
    const user = await requireAuth(ctx);

    // Create a minimal quiz immediately so we have an id and editor route.
    const { businessProfileId, input } = args;

    // Get the business profile to access the business name
    const businessProfile = await ctx.runQuery(
      api.businessProfiles.queries.getBusinessProfileById,
      {
        businessProfileId,
      }
    );

    if (!businessProfile) {
      throw new Error('Business profile not found');
    }

    const businessName = businessProfile.name;

    let title: string;
    let purpose: string;
    let prompt: string;

    if (input.kind === 'noIdea') {
      title = input.idea.ideaName;
      purpose = input.idea.ideaFullDescription;
      prompt = buildNoIdeaPrompt({
        businessName,
        ideaName: input.idea.ideaName,
        ideaOneLiner: input.idea.ideaOneLiner,
        ideaFullDescription: input.idea.ideaFullDescription,
        ideaSupportingStat: input.idea.ideaSupportingStat,
        userRequests: input.idea.userRequests || '',
      });
    } else {
      title = input.details.title;
      purpose = input.details.purpose;
      prompt = buildYesIdeaPrompt({
        businessName,
        title: input.details.title,
        purpose: input.details.purpose,
        fullDescription: input.details.fullDescription,
        userRequests: input.details.userRequests,
      });
    }

    const quizId: Id<'quizzes'> = await ctx.runMutation(api.quizzes.mutations.createMinimalQuiz, {
      businessProfileId,
      title,
      purpose,
    });

    // Extract userRequests from input
    const userRequests =
      input.kind === 'noIdea' ? input.idea.userRequests : input.details.userRequests;

    // Schedule parallel generator with the unified prompt
    const scheduledId = (await ctx.scheduler.runAfter(0, api.quizzes.actions.generateQuiz, {
      userId: user.workosUserId,
      businessProfileId,
      quizId,
      prompt,
      title,
      purpose,
      userRequests: userRequests || '',
    })) as Id<'_scheduled_functions'>;

    // Store creation job id on the quiz for status checks
    await ctx.db.patch(quizId, { creationJobId: scheduledId });

    return { quizId };
  },
});

// Retry quiz generation using existing title and purpose
export const retryQuizGeneration = zMutation({
  args: {
    quizId: zid('quizzes'),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const quiz = await getOwnedQuizOrNull(ctx, args.quizId, user.workosUserId);
    if (!quiz) {
      throw new Error('Quiz not found or unauthorized');
    }

    // Validate that title and purpose exist and meet minimum requirements
    if (!quiz.title || quiz.title.trim() === '') {
      throw new Error('Quiz title is required to retry generation');
    }
    if (!quiz.purpose || quiz.purpose.trim() === '' || quiz.purpose.length < 30) {
      throw new Error('Quiz purpose must be at least 30 characters to retry generation');
    }

    // Get the business profile to access the business name
    const businessProfile = await ctx.runQuery(
      api.businessProfiles.queries.getBusinessProfileById,
      {
        businessProfileId: quiz.businessProfileId,
      }
    );

    if (!businessProfile) {
      throw new Error('Business profile not found');
    }

    const businessName = businessProfile.name;

    // Build prompt using the existing title and purpose
    const prompt = buildYesIdeaPrompt({
      businessName,
      title: quiz.title,
      purpose: quiz.purpose,
      fullDescription: undefined,
      userRequests: undefined,
    });

    // Schedule the generation action
    const scheduledId = (await ctx.scheduler.runAfter(0, api.quizzes.actions.generateQuiz, {
      userId: user.workosUserId,
      businessProfileId: quiz.businessProfileId,
      quizId: args.quizId,
      prompt,
      title: quiz.title,
      purpose: quiz.purpose,
    })) as Id<'_scheduled_functions'>;

    // Update quiz with new creation job id
    await ctx.db.patch(args.quizId, { creationJobId: scheduledId });

    return { ok: true };
  },
});

// Internal mutation: finalize generation by writing Questions into the existing minimal draft
export const finalizeQuizGeneration = zInternalMutation({
  args: {
    userId: z.string(),
    quizId: zid('quizzes'),
    questions: z.any(),
    welcome: z.any(),
    outputInstructions: z.string().optional(),
    links: z.array(
      z.object({
        id: z.string(),
        url: z.string(),
        description: z.string(),
      })
    ),
  },
  handler: async (ctx, args) => {
    // Guard that quiz belongs to user
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz || quiz.userId !== args.userId) return null;

    // Load existing draft (created by createMinimalQuiz)
    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    const basePayload = draft?.payload ?? createDefaultQuizDraft();

    // Require core pieces
    const inputQuestions = Array.isArray(args.questions) ? args.questions : [];
    if (inputQuestions.length === 0) throw new Error('No questions generated');
    if (!args.welcome) throw new Error('No welcome screen generated');

    const base = basePayload as Record<string, unknown>;
    const baseResults =
      typeof base.results === 'object' && base.results !== null ? base.results : {};

    const nextPayload = {
      ...base,
      Q: inputQuestions,
      C: {
        ...(typeof base.C === 'object' && base.C !== null
          ? (base.C as Record<string, unknown>)
          : {}),
        welcome: args.welcome,
      },
      results: {
        ...createDefaultResultsDraft(),
        ...(baseResults as Record<string, unknown>),
        ...(args.outputInstructions && args.outputInstructions.trim().length > 0
          ? { outputInstructions: args.outputInstructions.trim() }
          : {}),
        links: args.links,
      },
    } as Record<string, unknown>;
    const parsed = QuizDraftPayloadSchema.parse(nextPayload);

    if (draft) {
      await ctx.db.patch(draft._id, {
        payload: parsed,
        updatedAt: Date.now(),
        updatedBy: quiz.userId,
      });
    } else {
      await ctx.db.insert('quizDrafts', {
        quizId: args.quizId,
        updatedAt: Date.now(),
        updatedBy: quiz.userId,
        payload: parsed,
      });
    }

    // Consume credits for paid quiz creation
    // Skip billing for onboarding quizzes (user.isOnboarded === false)
    const user = await ctx.db
      .query('users')
      .withIndex('by_workos_user_id', q => q.eq('workosUserId', args.userId))
      .unique();

    if (user?.isOnboarded) {
      await ctx.runMutation(internal.billing.usage.mutations.consume, {
        event: {
          eventType: 'QUIZ_CREATE',
          userId: args.userId,
          businessProfileId: quiz.businessProfileId,
          idempotencyKey: `quiz-create-${args.quizId}`,
        },
      });
    }

    return null;
  },
});

// Clear question images and delete the underlying blobs from storage
export const clearQuestionImages = zMutation({
  args: {
    quizId: zid('quizzes'),
    questionId: z.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);

    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    if (!draft) return null;

    const payload = QuizDraftPayloadSchema.parse(draft.payload);
    const questionIndex = payload.Q.findIndex(q => q.id === args.questionId);

    if (questionIndex === -1) return null;

    const question = payload.Q[questionIndex];
    if (!question) return null;

    const storageIds = question.images?.map(img => img.storageId) ?? [];

    // Clear images from question
    const nextQ = [...payload.Q];
    const originalQuestion = nextQ[questionIndex];
    if (!originalQuestion) return null;

    const { images: _removedImages, ...questionWithoutImages } = originalQuestion;
    nextQ[questionIndex] = questionWithoutImages as typeof originalQuestion;

    await ctx.db.patch(draft._id, {
      payload: { ...payload, Q: nextQ },
      updatedAt: Date.now(),
      updatedBy: user.workosUserId,
    });

    // Best-effort cleanup of storage blobs
    for (const storageId of storageIds) {
      try {
        await ctx.storage.delete(storageId);
      } catch {
        // best-effort cleanup - file may already be deleted or not exist
      }
    }

    return null;
  },
});

// Delete business logo image blob from storage
export const deleteBusinessLogoImage = zMutation({
  args: {
    quizId: zid('quizzes'),
    storageId: zid('_storage'),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);

    // Best-effort deletion - blob may already be deleted
    try {
      await ctx.storage.delete(args.storageId);
    } catch {
      // Already deleted or doesn't exist
    }

    return null;
  },
});

// Delete custom social preview image blob from storage
export const deleteSocialPreviewImage = zMutation({
  args: {
    quizId: zid('quizzes'),
    storageId: zid('_storage'),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);

    try {
      await ctx.storage.delete(args.storageId);
    } catch {
      // Best-effort cleanup; ignore missing files
    }

    return null;
  },
});

// Delete (soft delete) a quiz by setting isDeleted to true and deactivating any active release
export const deleteQuiz = zMutation({
  args: {
    quizId: zid('quizzes'),
  },
  returns: z.union([
    z.object({ ok: z.literal(true) }),
    z.object({ ok: z.literal(false), code: z.string(), message: z.string().optional() }),
  ]),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    // First check if quiz exists and is owned by user
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz) {
      throw new Error('Quiz not found');
    }
    if (quiz.userId !== user.workosUserId) {
      throw new Error('Unauthorized');
    }

    // Check if already deleted (before ensureQuizOwnedBy which throws for deleted quizzes)
    if (quiz.isDeleted === true) {
      return { ok: false, code: 'ALREADY_DELETED', message: 'Quiz is already deleted' };
    }

    // Set isDeleted to true and deactivate any active release
    await ctx.db.patch(args.quizId, {
      isDeleted: true,
      activeReleaseId: null,
    });

    return { ok: true as const };
  },
});

// Publish Draft -> Release, validate strictly, reject if identical to previous release
//
export const publishDraft = zMutation({
  args: {
    quizId: zid('quizzes'),
    expectedUpdatedAt: z.number().optional(),
  },
  returns: z.union([
    z.object({
      ok: z.literal(true),
      releaseId: zid('quizReleases'),
      version: z.number(),
    }),
    z.object({
      ok: z.literal(false),
      code: z.string(),
      message: z.string().optional(),
      errors: z.array(z.string()).optional(),
      issues: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
      latestReleaseId: zid('quizReleases').optional(),
    }),
  ]),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    if (!(await getOwnedQuizOrNull(ctx, args.quizId, user.workosUserId))) {
      return { ok: false as const, code: 'UNAUTHORIZED', message: 'Not found' };
    }

    // Determine the payload to publish from the persisted draft
    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();
    if (!draft) {
      return {
        ok: false as const,
        code: 'NOT_FOUND',
        message: 'No draft to publish',
      };
    }
    /**
     * * Note: This check prevents race conditions.
     * * The frontend should ensure before publishing that:
     * *   1. They manually save a draft via `upsertDraft + getDraft`
     * *   2. They get the draft's `updatedAt` timestamp
     * *   3. They pass this timestamp to `publishDraft`
     */
    if (args.expectedUpdatedAt !== undefined && draft.updatedAt !== args.expectedUpdatedAt) {
      return {
        ok: false as const,
        code: 'STALE_DRAFT',
        message: 'Draft timestamp mismatch; please save/reload before publishing',
      };
    }
    const payloadToPublish = draft.payload;

    // Strict validation for Release
    const validation = validateReleasePayload(payloadToPublish);
    if (!validation.ok) {
      return {
        ok: false as const,
        code: 'VALIDATION_ERROR',
        errors: validation.errors,
      };
    }

    // Determine next version and detect identical content
    const latest = await ctx.db
      .query('quizReleases')
      .withIndex('by_quiz_version', q => q.eq('quizId', args.quizId))
      .order('desc')
      .take(1);

    const latestRelease = latest[0] ?? null;
    const nextVersion = latestRelease ? latestRelease.version + 1 : 1;

    if (latestRelease) {
      const prevCanonical = stringify(latestRelease.payload);
      const nextCanonical = stringify(payloadToPublish);
      if (prevCanonical === nextCanonical) {
        return {
          ok: false as const,
          code: 'NO_CHANGES',
          message: 'Draft payload is identical to the previous release',
          latestReleaseId: latestRelease._id,
        };
      }
    }

    // Insert release
    const releaseId = await ctx.db.insert('quizReleases', {
      quizId: args.quizId,
      version: nextVersion,
      publishedAt: Date.now(),
      publishedBy: user.workosUserId,
      payload: payloadToPublish,
    });

    // Activate newly published release
    await ctx.db.patch(args.quizId, { activeReleaseId: releaseId });

    return { ok: true as const, releaseId, version: nextVersion };
  },
});

// Activate a specific release for a quiz
export const activateRelease = zMutation({
  args: {
    quizId: zid('quizzes'),
    releaseId: zid('quizReleases'),
  },
  returns: z.union([
    z.object({ ok: z.literal(true) }),
    z.object({
      ok: z.literal(false),
      code: z.string(),
      message: z.string().optional(),
    }),
  ]),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    if (!(await getOwnedQuizOrNull(ctx, args.quizId, user.workosUserId))) {
      return { ok: false as const, code: 'UNAUTHORIZED', message: 'Not found' };
    }

    const release = await ctx.db.get(args.releaseId);
    if (!release || release.quizId !== args.quizId) {
      return {
        ok: false as const,
        code: 'NOT_FOUND',
        message: 'Release not found',
      };
    }

    await ctx.db.patch(args.quizId, { activeReleaseId: args.releaseId });
    return { ok: true as const };
  },
});

// Deactivate quiz (turn off active release)
export const deactivateQuiz = zMutation({
  args: { quizId: zid('quizzes') },
  returns: z.union([
    z.object({ ok: z.literal(true) }),
    z.object({
      ok: z.literal(false),
      code: z.string(),
      message: z.string().optional(),
    }),
  ]),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    if (!(await getOwnedQuizOrNull(ctx, args.quizId, user.workosUserId))) {
      return { ok: false as const, code: 'UNAUTHORIZED', message: 'Not found' };
    }
    await ctx.db.patch(args.quizId, { activeReleaseId: null });
    return { ok: true as const };
  },
});

export const updateQuizTitle = zMutation({
  args: { quizId: zid('quizzes'), title: z.string(), purpose: z.string() },
  returns: z.union([
    z.object({ ok: z.literal(true) }),
    z.object({
      ok: z.literal(false),
      code: z.string(),
      message: z.string().optional(),
    }),
  ]),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    if (!(await getOwnedQuizOrNull(ctx, args.quizId, user.workosUserId))) {
      return { ok: false as const, code: 'UNAUTHORIZED', message: 'Not found' };
    }
    await ctx.db.patch(args.quizId, {
      title: args.title,
      purpose: args.purpose,
    });
    return { ok: true as const };
  },
});

// Internal mutation for updating quiz title/purpose (used by generation actions)
export const internalUpdateQuizTitle = zInternalMutation({
  args: {
    userId: z.string(),
    quizId: zid('quizzes'),
    title: z.string(),
    purpose: z.string(),
  },
  handler: async (ctx, args) => {
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz || quiz.userId !== args.userId) {
      throw new Error('Quiz not found or unauthorized');
    }
    await ctx.db.patch(args.quizId, {
      title: args.title,
      purpose: args.purpose,
    });
    return null;
  },
});

export const updateQuizSyncSettings = zMutation({
  args: {
    quizId: zid('quizzes'),
    sync: z.object({
      hubspot: z
        .object({
          enabled: z.boolean(),
        })
        .optional(),
      pipedrive: z
        .object({
          enabled: z.boolean(),
        })
        .optional(),
    }),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const quiz = await getOwnedQuizOrNull(ctx, args.quizId, user.workosUserId);
    if (!quiz) {
      return { ok: false as const, code: 'UNAUTHORIZED', message: 'Not found' };
    }
    // Merge new sync settings with existing ones to avoid losing other provider settings
    await ctx.db.patch(args.quizId, {
      sync: {
        ...quiz.sync,
        ...args.sync,
      },
    });
    return { ok: true as const };
  },
});

export const internalUpdateQuizSyncSettings = zInternalMutation({
  args: {
    userId: z.string(),
    quizId: zid('quizzes'),
    sync: z.object({
      hubspot: z
        .object({
          enabled: z.boolean(),
        })
        .optional(),
      pipedrive: z
        .object({
          enabled: z.boolean(),
        })
        .optional(),
    }),
  },
  handler: async (ctx, args) => {
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz || quiz.userId !== args.userId) {
      throw new Error('Quiz not found or unauthorized');
    }
    // Merge new sync settings with existing ones to avoid losing other provider settings
    await ctx.db.patch(args.quizId, {
      sync: {
        ...quiz.sync,
        ...args.sync,
      },
    });
    return null;
  },
});
