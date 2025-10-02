import { z } from 'zod';
import { zid } from 'convex-helpers/server/zod';
import {
  QuizDraftPayloadSchema,
  validateReleasePayload,
  DEFAULT_QUIZ_THEME,
  createDefaultResultsDraft,
} from '@aery/types';
import { requireAuth } from '../users/utils';
import { ensureQuizOwnedBy } from '../users/ownership';
import stringify from 'fast-json-stable-stringify';
import { zMutation } from '../utils/zod';
import { v } from 'convex/values';
import { mutation } from '../_generated/server';
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx } from '../_generated/server';
import type { WorkOSUserId } from '../users/ids';
import { internal } from '../_generated/api';
import { api } from '../_generated/api';
import { internalMutation } from '../_generated/server';

// Quiz generation action moved to quizzes/actions.ts

const loadOwnedQuizOrNull = async (
  ctx: MutationCtx,
  quizId: Id<'quizzes'>,
  ownerId: WorkOSUserId
): Promise<Doc<'quizzes'> | null> => {
  try {
    return await ensureQuizOwnedBy(ctx, quizId, ownerId);
  } catch (error) {
    if (error instanceof Error) {
      if (
        error.message === 'Quiz not found' ||
        error.message === 'Unauthorized'
      ) {
        return null;
      }
    }
    throw error;
  }
};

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
      issues: z
        .array(z.object({ path: z.string(), message: z.string() }))
        .optional(),
    }),
  ]),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    if (!(await loadOwnedQuizOrNull(ctx, args.quizId, user.workosUserId))) {
      return { ok: false as const, code: 'UNAUTHORIZED', message: 'Not found' };
    }
    const parsed = QuizDraftPayloadSchema.safeParse(args.payload);
    if (!parsed.success) {
      const errors = parsed.error.issues.map(
        i => `${i.path.join('.')}: ${i.message}`
      );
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
    });

    const minimalDraft = {
      Q: [],
      C: {
        theme: DEFAULT_QUIZ_THEME,
      },
      results: createDefaultResultsDraft(),
    } as const;

    // Validate the draft shape with the shared schema
    const parsed = QuizDraftPayloadSchema.parse(minimalDraft);
    await ctx.db.insert('quizDrafts', {
      quizId: quizId,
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

// Public mutation: schedule quiz generation and store the scheduled id on the user
export const startQuizCreation = mutation({
  args: {
    businessProfileId: v.id('businessProfiles'),
    idea: v.object({
      ideaName: v.string(),
      ideaOneLiner: v.string(),
      ideaFullDescription: v.string(),
      ideaSupportingStat: v.object({ text: v.string(), source: v.string() }),
      ideaSlot: v.union(
        v.literal('best'),
        v.literal('runner_up'),
        v.literal('creative')
      ),
    }),
  },
  returns: v.union(v.id('_scheduled_functions'), v.null()),
  handler: async (ctx, args): Promise<Id<'_scheduled_functions'> | null> => {
    const user = await requireAuth(ctx);

    const scheduledId = (await ctx.scheduler.runAfter(
      0,
      internal.quizzes.actions.runQuizGeneration,
      {
        userId: user.workosUserId,
        businessProfileId: args.businessProfileId,
        idea: args.idea,
      }
    )) as Id<'_scheduled_functions'>;

    // Track scheduled id on user for status polling
    const me = await ctx.db
      .query('users')
      .withIndex('by_workos_user_id', q =>
        q.eq('workosUserId', user.workosUserId)
      )
      .first();
    if (me) {
      const arr = me.quizCreationJobIds ?? [];
      await ctx.db.patch(me._id, { quizCreationJobIds: [...arr, scheduledId] });
    }
    return scheduledId;
  },
});

// Unified mutation to begin quiz creation from either flow.
// Accepts a discriminated union and composes a single prompt string for the action.
export const beginQuizCreation = mutation({
  args: {
    businessProfileId: v.id('businessProfiles'),
    input: v.union(
      v.object({
        kind: v.literal('noIdea'),
        idea: v.object({
          ideaName: v.string(),
          ideaOneLiner: v.string(),
          ideaFullDescription: v.string(),
          ideaSupportingStat: v.object({
            text: v.string(),
            source: v.string(),
          }),
          ideaSlot: v.union(
            v.literal('best'),
            v.literal('runner_up'),
            v.literal('creative')
          ),
        }),
      }),
      v.object({
        kind: v.literal('yesIdea'),
        details: v.object({
          title: v.string(),
          purpose: v.string(),
          fullDescription: v.string(),
          userRequests: v.string(),
        }),
      })
    ),
  },
  returns: v.object({ quizId: v.id('quizzes') }),
  handler: async (ctx, args): Promise<{ quizId: Id<'quizzes'> }> => {
    const user = await requireAuth(ctx);

    // Create a minimal quiz immediately so we have an id and editor route.
    const { businessProfileId, input } = args;

    let title: string;
    let purpose: string;
    let prompt: string;

    if (input.kind === 'noIdea') {
      title = input.idea.ideaName;
      purpose = input.idea.ideaFullDescription;
      // Quick sketch of a single prompt string gathering context; improved later
      prompt = `Create quiz from chosen idea.\nName: ${input.idea.ideaName}\nOne-liner: ${input.idea.ideaOneLiner}\nDescription: ${input.idea.ideaFullDescription}\nStat: ${input.idea.ideaSupportingStat.text} (source: ${input.idea.ideaSupportingStat.source})`;
    } else {
      title = input.details.title;
      purpose = input.details.purpose;
      prompt = `Create quiz from user-provided details.\nTitle: ${input.details.title}\nPurpose: ${input.details.purpose}\nFull Description: ${input.details.fullDescription}\nUser Requests: ${input.details.userRequests}`;
    }

    const quizId: Id<'quizzes'> = await ctx.runMutation(
      api.quizzes.mutations.createMinimalQuiz,
      {
        businessProfileId,
        title,
        purpose,
      }
    );

    // Schedule dummy generator with the unified prompt
    const scheduledId = (await ctx.scheduler.runAfter(
      0,
      internal.quizzes.actions.generateQuizFromPrompt,
      {
        userId: user.workosUserId,
        businessProfileId,
        quizId,
        prompt,
      }
    )) as Id<'_scheduled_functions'>;

    // Store creation job id on the quiz for status checks
    await ctx.db.patch(quizId, { creationJobId: scheduledId });

    return { quizId };
  },
});

// Internal mutation: finalize generation by writing Questions into the existing minimal draft
export const finalizeQuizGeneration = internalMutation({
  args: {
    userId: v.string(),
    quizId: v.id('quizzes'),
    // Accept a broad payload; we'll validate strictly when assembling the draft
    questions: v.any(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    // Guard that quiz belongs to user
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz || quiz.userId !== args.userId) return null;

    // Load existing draft (created by createMinimalQuiz)
    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    const basePayload = draft?.payload ?? {
      Q: [],
      C: { theme: DEFAULT_QUIZ_THEME },
      results: createDefaultResultsDraft(),
    };

    const inputQuestions = Array.isArray(args.questions) ? args.questions : [];
    const nextPayload = { ...basePayload, Q: inputQuestions };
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

    return null;
  },
});

// Save quiz-level logo reference on the draft payload C.logoStorageId (and optionally logoUrl when immediately resolvable)
export const setQuizLogo = mutation({
  args: {
    quizId: v.id('quizzes'),
    storageId: v.id('_storage'),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);

    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    if (!draft) return null;

    const payload = QuizDraftPayloadSchema.parse(draft.payload);
    const nextC = { ...payload.C };
    nextC.logoStorageId = args.storageId;
    const nextPayload = { ...payload, C: nextC };
    await ctx.db.patch(draft._id, {
      payload: nextPayload,
      updatedAt: Date.now(),
      updatedBy: user.workosUserId,
    });
    return null;
  },
});

// Clear quiz-level logo and optionally delete the underlying blob if owned
export const clearQuizLogo = mutation({
  args: {
    quizId: v.id('quizzes'),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);

    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    if (!draft) return null;

    const payload = QuizDraftPayloadSchema.parse(draft.payload);
    const storageId = payload.C?.logoStorageId;

    // Clear from draft
    const nextC = { ...(payload.C ?? {}) };
    delete nextC.logoStorageId;
    const next = { ...payload, C: nextC };

    await ctx.db.patch(draft._id, {
      payload: next,
      updatedAt: Date.now(),
      updatedBy: user.workosUserId,
    });

    if (storageId) {
      try {
        await ctx.storage.delete(storageId);
      } catch {
        // best-effort cleanup
      }
    }
    return null;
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
      issues: z
        .array(z.object({ path: z.string(), message: z.string() }))
        .optional(),
    }),
  ]),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    if (!(await loadOwnedQuizOrNull(ctx, args.quizId, user.workosUserId))) {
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
    if (
      args.expectedUpdatedAt !== undefined &&
      draft.updatedAt !== args.expectedUpdatedAt
    ) {
      return {
        ok: false as const,
        code: 'STALE_DRAFT',
        message:
          'Draft timestamp mismatch; please save/reload before publishing',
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

    if (!(await loadOwnedQuizOrNull(ctx, args.quizId, user.workosUserId))) {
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
    if (!(await loadOwnedQuizOrNull(ctx, args.quizId, user.workosUserId))) {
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
    if (!(await loadOwnedQuizOrNull(ctx, args.quizId, user.workosUserId))) {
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
export const internalUpdateQuizTitle = internalMutation({
  args: {
    userId: v.string(),
    quizId: v.id('quizzes'),
    title: v.string(),
    purpose: v.string(),
  },
  returns: v.null(),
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
