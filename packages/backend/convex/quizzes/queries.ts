import { z } from 'zod';
import { zid, zodToConvex } from 'convex-helpers/server/zod';
import { requireAuth } from '../users/utils';
import { validateReleasePayload } from '../quizzes/validate';
import { zQuery } from '../utils/zod';
import { QuizDraftPayloadSchema, QuizReleasePayloadSchema } from '@aery/types';
import { query } from '../_generated/server';
import { v } from 'convex/values';

// Return the single draft for a quiz, or null if none exists.
// Shape: { draftId, payload, updatedAt } | null
export const getDraft = query({
  args: { quizId: v.id('quizzes') },
  returns: v.union(
    v.object({
      draftId: v.id('quizDrafts'),
      payload: zodToConvex(QuizDraftPayloadSchema),
      updatedAt: v.number(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz || quiz.userId !== user.workosUserId) {
      return null;
    }

    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    if (!draft) return null;

    // Must explicitly parse here because `zodToConvex` does not perform refine logic in validation
    const payload = QuizDraftPayloadSchema.parse(draft.payload);

    return {
      draftId: draft._id,
      payload,
      updatedAt: draft.updatedAt,
    };
  },
});

// Fetch quiz meta by id for editor (slug, title, activeReleaseId)
export const getQuizMeta = zQuery({
  args: { quizId: zid('quizzes') },
  returns: z.union([
    z.object({
      title: z.string(),
      purpose: z.string(),
      slug: z.string(),
      activeReleaseId: z.union([zid('quizReleases'), z.null()]),
    }),
    z.null(),
  ]),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz || quiz.userId !== user.workosUserId) return null;
    return {
      title: quiz.title,
      purpose: quiz.purpose,
      slug: quiz.slug,
      activeReleaseId: quiz.activeReleaseId,
    } as const;
  },
});

// List quizzes for the current user's active business profile (descending by creation time)
export const listForActiveProfile = zQuery({
  args: {},
  returns: z.array(
    z.object({
      _id: zid('quizzes'),
      _creationTime: z.number(),
      title: z.string(),
      purpose: z.string(),
      businessProfileId: zid('businessProfiles'),
      activeReleaseId: z.union([zid('quizReleases'), z.null()]),
    })
  ),
  handler: async ctx => {
    const user = await requireAuth(ctx);
    const profileId = user.activeBusinessProfileId;
    if (!profileId) {
      return [];
    }

    const rows = await ctx.db
      .query('quizzes')
      .withIndex('by_user_and_profile', q =>
        q.eq('userId', user.workosUserId).eq('businessProfileId', profileId)
      )
      .order('desc')
      .collect();

    return rows.map(r => ({
      _id: r._id,
      _creationTime: r._creationTime,
      title: r.title,
      purpose: r.purpose,
      businessProfileId: r.businessProfileId,
      activeReleaseId: r.activeReleaseId,
    }));
  },
});

// List releases for a quiz (descending by version) and include the activeReleaseId
export const listReleasesForQuiz = zQuery({
  args: { quizId: zid('quizzes') },
  returns: z.object({
    activeReleaseId: z.union([zid('quizReleases'), z.null()]),
    releases: z.array(
      z.object({
        _id: zid('quizReleases'),
        version: z.number(),
        publishedAt: z.number(),
        publishedBy: z.string(),
      })
    ),
  }),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz || quiz.userId !== user.workosUserId) {
      return { activeReleaseId: null, releases: [] };
    }

    const rows = await ctx.db
      .query('quizReleases')
      .withIndex('by_quiz_version', q => q.eq('quizId', args.quizId))
      .order('desc')
      .collect();

    return {
      activeReleaseId: quiz.activeReleaseId,
      releases: rows.map(r => ({
        _id: r._id,
        version: r.version,
        publishedAt: r.publishedAt,
        publishedBy: r.publishedBy,
      })),
    };
  },
});

// Creation status by quizId based on stored creationJobId
export const getQuizCreationStatus = zQuery({
  args: { quizId: zid('quizzes') },
  returns: z.object({
    state: z.union([
      z.literal('idle'),
      z.literal('pending'),
      z.literal('inProgress'),
      z.literal('success'),
      z.literal('failed'),
      z.literal('canceled'),
    ]),
    jobId: z.union([zid('_scheduled_functions'), z.null()]),
  }),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz || quiz.userId !== user.workosUserId) {
      return { state: 'idle' as const, jobId: null };
    }

    const jobId = quiz.creationJobId ?? null;
    if (!jobId) return { state: 'idle' as const, jobId: null };

    try {
      const job = await ctx.db.system.get(jobId);
      const kind = (job?.state?.kind ?? 'pending') as
        | 'pending'
        | 'inProgress'
        | 'success'
        | 'failed'
        | 'canceled';
      // Map directly to our union with an 'idle' fallback handled above
      return { state: kind, jobId } as const;
    } catch {
      // If we cannot read the job, assume idle (defensive)
      return { state: 'idle' as const, jobId: null };
    }
  },
});

// Public runtime query: load release payload by quiz slug
// Returns { quizId, releaseId, payload } or null if not published/not found
export const getRuntimeReleaseBySlug = zQuery({
  args: { slug: z.string().optional() },
  returns: z.union([
    z.object({
      quizId: zid('quizzes'),
      title: z.string(),
      slug: z.string(),
      logoUrl: z.string().url().optional(),
      releaseId: zid('quizReleases'),
      payload: QuizReleasePayloadSchema,
    }),
    z.null(),
  ]),
  handler: async (ctx, args) => {
    const slug = args.slug;
    if (!slug) return null;

    // Locate quiz by slug (defensive against legacy duplicates)
    const quiz = await ctx.db
      .query('quizzes')
      .withIndex('by_slug', q => q.eq('slug', slug))
      .unique();
    if (!quiz || !quiz.activeReleaseId) return null;

    // Load active release payload
    const releaseId = quiz.activeReleaseId;
    const release = await ctx.db.get(releaseId);
    if (!release) return null;
    const validation = validateReleasePayload(release.payload);
    if (!validation.ok) return null;

    const payload = QuizReleasePayloadSchema.parse(release.payload);
    let logoUrl: string | undefined = undefined;
    try {
      const storageId = payload.C?.logoStorageId;
      // Get Logo with logo query
      if (storageId) {
        const url = await ctx.storage.getUrl(storageId);
        if (url) {
          logoUrl = url;
        }
      }
    } catch {
      // best effort; ignore errors
    }
    return {
      quizId: quiz._id,
      title: quiz.title,
      slug: quiz.slug,
      releaseId,
      payload,
      logoUrl,
    };
  },
});

// Status query: returns a running/scheduled quiz-creation job id if any, else null
export const getRunningQuizCreationJobId = query({
  args: {},
  returns: v.union(v.id('_scheduled_functions'), v.null()),
  handler: async ctx => {
    const user = await requireAuth(ctx);
    const ids = (
      await ctx.db
        .query('users')
        .withIndex('by_workos_user_id', q =>
          q.eq('workosUserId', user.workosUserId)
        )
        .first()
    )?.quizCreationJobIds;
    const jobIds = ids ?? [];
    for (const id of jobIds) {
      const job = await ctx.db.system.get(id);
      const kind = job?.state?.kind;
      if (kind === 'pending' || kind === 'inProgress') {
        return id;
      }
    }
    return null;
  },
});

// Status query: return the last quiz creation result (quizId + createdAt) if present
