import {
  QuizReleasePayloadSchema,
  validateDraftAsRelease,
  validateReleasePayload,
} from '@aery/types';
import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import type { Id } from '../_generated/dataModel';
import type { QueryCtx } from '../_generated/server';
import { ensureQuizOwnedBy } from '../users/ownership';
import { requireAuth } from '../users/utils';
import { zQuery } from '../utils/zod';

// Public runtime query: load release payload by quiz slug
// Returns { quizId, releaseId, payload } or null if not published/not found
export const getRuntimeReleaseBySlug = zQuery({
  args: { slug: z.string().optional() },
  returns: z.union([
    z.object({
      quizId: zid('quizzes'),
      title: z.string(),
      slug: z.string(),
      assistantLogoUrl: z.string().url().optional(),
      welcomeImageUrl: z.string().url().optional(),
      releaseId: zid('quizReleases'),
      payload: QuizReleasePayloadSchema,
    }),
    z.null(),
  ]),
  handler: async (ctx: QueryCtx, args: { slug?: string }) => {
    const slug = args.slug;
    if (!slug) return null;

    // Locate quiz by slug (defensive against legacy duplicates)
    const quiz = await ctx.db
      .query('quizzes')
      // Type of `q` is inferred by Convex; no explicit annotation required
      .withIndex('by_slug', q => q.eq('slug', slug))
      .unique();
    if (!quiz?.activeReleaseId) return null;

    // Load active release payload
    const releaseId = quiz.activeReleaseId;
    const release = await ctx.db.get(releaseId);
    if (!release) return null;
    const validation = validateReleasePayload(release.payload);
    if (!validation.ok) return null;

    const payload = QuizReleasePayloadSchema.parse(release.payload);
    let assistantLogoUrl: string | undefined;
    let welcomeImageUrl: string | undefined;
    try {
      // Get assistant logo if type is 'image'
      const assistantLogoStorageId =
        payload.C?.assistantLogo?.type === 'image'
          ? payload.C?.assistantLogo?.imageStorageId
          : undefined;
      if (assistantLogoStorageId) {
        const url = await ctx.storage.getUrl(assistantLogoStorageId);
        if (url) {
          assistantLogoUrl = url;
        }
      }
      const welcomeImage = payload.C.welcome.image ?? null;
      if (welcomeImage && 'url' in welcomeImage && welcomeImage.url) {
        welcomeImageUrl = welcomeImage.url;
      } else if (welcomeImage && 'storageId' in welcomeImage && welcomeImage.storageId) {
        const imageUrl = await ctx.storage.getUrl(welcomeImage.storageId);
        if (imageUrl) {
          welcomeImageUrl = imageUrl;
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
      assistantLogoUrl,
      welcomeImageUrl,
    };
  },
});

// Returns the minimal context required to generate runtime results for a release
export const getResultsRuntimeContext = zQuery({
  args: { releaseId: zid('quizReleases') },
  handler: async (ctx: QueryCtx, args: { releaseId: Id<'quizReleases'> }) => {
    const release = await ctx.db.get(args.releaseId);
    if (!release) {
      throw new Error('Release not found');
    }
    const quiz = await ctx.db.get(release.quizId);
    if (!quiz) {
      throw new Error('Quiz not found');
    }
    const businessProfile = await ctx.db.get(quiz.businessProfileId);

    const validation = validateReleasePayload(release.payload);
    if (!validation.ok) {
      throw new Error('Invalid release payload');
    }
    const payload = QuizReleasePayloadSchema.parse(release.payload);

    return {
      resultsPrompt: payload.results.prompt,
      quizTitle: quiz.title,
      quizPurpose: quiz.purpose,
      businessSummary: businessProfile?.summary ?? '',
      questions: payload.Q,
    };
  },
});

// Returns the minimal context required to generate preview results for a draft
// This requires authentication and checks quiz ownership
export const getResultsPreviewContext = zQuery({
  args: { quizId: zid('quizzes') },
  handler: async (ctx: QueryCtx, args: { quizId: Id<'quizzes'> }) => {
    const user = await requireAuth(ctx);
    const quiz = await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);

    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    if (!draft) {
      throw new Error('Draft not found');
    }

    const businessProfile = await ctx.db.get(quiz.businessProfileId);

    // Validate draft as release to ensure it's complete enough for result generation
    const validation = validateDraftAsRelease(draft.payload);
    if (!validation.ok) {
      throw new Error('Draft is not ready for result generation');
    }

    const payload = QuizReleasePayloadSchema.parse(validation.payload);

    return {
      resultsPrompt: payload.results.prompt,
      quizTitle: quiz.title,
      quizPurpose: quiz.purpose,
      businessSummary: businessProfile?.summary ?? '',
      questions: payload.Q,
    };
  },
});
