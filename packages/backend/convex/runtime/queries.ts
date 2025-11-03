import {
  QuizReleasePayloadSchema,
  type ResultsLink,
  validateDraftAsRelease,
  validateReleasePayload,
} from '@aery/types';
import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import type { Id } from '../_generated/dataModel';
import type { QueryCtx } from '../_generated/server';
import { ensureQuizOwnedBy } from '../users/ownership';
import { requireAuth } from '../users/utils';
import { zInternalQuery, zQuery } from '../utils/zod';

// ============================================================================
// SHARED RUNTIME TYPES
// ============================================================================

/**
 * Transformed image type for runtime (storageId → url)
 */
export type ResultsImageWithUrl = {
  description: string;
  url: string;
};

/**
 * Context required to generate quiz results at runtime.
 * Single source of truth for the runtime context shape.
 */
export type ResultsRuntimeContext = {
  resultsPrompt: string;
  customInstructions: string;
  links: ResultsLink[];
  images: ResultsImageWithUrl[];
  quizTitle: string;
  quizPurpose: string;
  businessSummary: string;
  questions: unknown[];
  leadScoringConfig: { mode: 'smart' } | { mode: 'custom'; prompt: string };
  knowledgeNamespace: string;
};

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
      businessLogoUrl: z.string().url().optional(),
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
    let businessLogoUrl: string | undefined;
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
      // Get business logo if enabled and has image
      const businessLogoStorageId =
        payload.C?.businessLogo?.enabled && payload.C?.businessLogo?.imageStorageId
          ? payload.C.businessLogo.imageStorageId
          : undefined;
      if (businessLogoStorageId) {
        const url = await ctx.storage.getUrl(businessLogoStorageId);
        if (url) {
          businessLogoUrl = url;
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
      businessLogoUrl,
    };
  },
});

// Returns the minimal context required to generate runtime results for a release
export const getResultsRuntimeContext = zQuery({
  args: { releaseId: zid('quizReleases') },
  handler: async (
    ctx: QueryCtx,
    args: { releaseId: Id<'quizReleases'> }
  ): Promise<ResultsRuntimeContext> => {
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

    // Get image URLs for all images in the results
    const imageUrls: ResultsImageWithUrl[] = [];
    for (const image of payload.results.images) {
      const url = await ctx.storage.getUrl(image.storageId);
      if (url) {
        imageUrls.push({ description: image.description, url });
      }
    }

    return {
      resultsPrompt: payload.results.prompt,
      customInstructions: payload.results.customInstructions,
      links: payload.results.links,
      images: imageUrls,
      quizTitle: quiz.title,
      quizPurpose: quiz.purpose,
      businessSummary: businessProfile?.summary ?? '',
      questions: payload.Q,
      leadScoringConfig: payload.C.leads.scoring,
      knowledgeNamespace: `${quiz.userId}:${quiz._id}`,
    };
  },
});

// Returns the minimal context required to generate preview results for a draft
// This requires authentication and checks quiz ownership
export const getResultsPreviewContext = zQuery({
  args: { quizId: zid('quizzes') },
  handler: async (
    ctx: QueryCtx,
    args: { quizId: Id<'quizzes'> }
  ): Promise<ResultsRuntimeContext> => {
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

    // Get image URLs for all images in the results
    const imageUrls: ResultsImageWithUrl[] = [];
    for (const image of payload.results.images) {
      const url = await ctx.storage.getUrl(image.storageId);
      if (url) {
        imageUrls.push({ description: image.description, url });
      }
    }

    return {
      resultsPrompt: payload.results.prompt,
      customInstructions: payload.results.customInstructions,
      links: payload.results.links,
      images: imageUrls,
      quizTitle: quiz.title,
      quizPurpose: quiz.purpose,
      businessSummary: businessProfile?.summary ?? '',
      questions: payload.Q,
      leadScoringConfig: payload.C.leads.scoring,
      knowledgeNamespace: `${quiz.userId}:${quiz._id}`,
    };
  },
});

export const _internalGetSubmissionDetails = zInternalQuery({
  args: { submissionId: zid('submissions') },
  handler: async (ctx, { submissionId }) => {
    const submission = await ctx.db.get(submissionId);

    if (!submission) {
      throw new Error('Submission not found');
    }

    if (!submission.releaseId) {
      throw new Error('Submission is not a release (called from preview)');
    }

    const release = await ctx.db.get(submission.releaseId);
    if (!release) {
      throw new Error('Release not found');
    }

    const quiz = await ctx.db.get(submission.quizId);
    if (!quiz) {
      throw new Error('Quiz not found');
    }

    const profile = await ctx.db.get(quiz.businessProfileId);
    if (!profile || !profile.summary) {
      throw new Error('Invalid profile');
    }

    const payload = QuizReleasePayloadSchema.parse(release.payload);
    const questions = payload.Q;
    const leadScoringConfig = payload.C.leads.scoring;

    return {
      quizOwnerId: profile.userId,
      quizId: quiz._id,
      businessProfileId: profile._id,
      businessProfileSummary: profile.summary ?? '',
      quizPurpose: quiz.purpose,
      answers: submission.answers,
      questions,
      leadScoringConfig,
    };
  },
});
