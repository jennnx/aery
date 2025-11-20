import {
  coerceResultsModel,
  QuizReleasePayloadSchema,
  type ResultsLink,
  type ResultsModel,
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
 * Image type for runtime results (keeps storage ID for CDN URL generation)
 */
export type ResultsImageWithStorageId = {
  description: string;
  storageId: Id<'_storage'>;
};

/**
 * Context required to generate quiz results at runtime.
 * Single source of truth for the runtime context shape.
 */
export type ResultsRuntimeContext = {
  resultsModel: ResultsModel;
  outputInstructions: string;
  customInstructions: string;
  links: ResultsLink[];
  images: ResultsImageWithStorageId[];
  quizTitle: string;
  quizPurpose: string;
  businessSummary: string;
  questions: unknown[];
  leadScoringConfig: { mode: 'smart' } | { mode: 'custom'; prompt: string };
  knowledgeNamespace: string;
};

/**
 * Minimal context required for lead scoring only.
 * Contains only the fields needed by generateLeadScoring.
 */
export type LeadScoringContext = {
  quizPurpose: string;
  businessSummary: string;
  questions: unknown[];
  leadScoringConfig: { mode: 'smart' } | { mode: 'custom'; prompt: string };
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
      assistantLogoStorageId: zid('_storage').optional(),
      welcomeImageStorageId: zid('_storage').optional(),
      welcomeImageExternalUrl: z.string().url().optional(),
      businessLogoStorageId: zid('_storage').optional(),
      socialPreviewImageStorageId: zid('_storage').optional(),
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
    let assistantLogoStorageId: Id<'_storage'> | undefined;
    let welcomeImageStorageId: Id<'_storage'> | undefined;
    let welcomeImageExternalUrl: string | undefined;
    let businessLogoStorageId: Id<'_storage'> | undefined;
    let socialPreviewImageStorageId: Id<'_storage'> | undefined;

    // Get assistant logo storage ID if type is 'image'
    if (payload.C?.assistantLogo?.type === 'image') {
      assistantLogoStorageId = payload.C.assistantLogo.imageStorageId;
    }

    // Get welcome image - can be external URL or storage ID
    const welcomeImage = payload.C.welcome.image ?? null;
    if (welcomeImage) {
      if ('url' in welcomeImage && welcomeImage.url) {
        welcomeImageExternalUrl = welcomeImage.url;
      } else if ('storageId' in welcomeImage && welcomeImage.storageId) {
        welcomeImageStorageId = welcomeImage.storageId;
      }
    }

    // Get business logo storage ID if enabled and has image
    if (payload.C?.businessLogo?.enabled && payload.C?.businessLogo?.imageStorageId) {
      businessLogoStorageId = payload.C.businessLogo.imageStorageId;
    }

    if (payload.C?.socialPreview?.ogImage?.storageId) {
      socialPreviewImageStorageId = payload.C.socialPreview.ogImage.storageId;
    }

    return {
      quizId: quiz._id,
      title: quiz.title,
      slug: quiz.slug,
      releaseId,
      payload,
      assistantLogoStorageId,
      welcomeImageStorageId,
      welcomeImageExternalUrl,
      businessLogoStorageId,
      socialPreviewImageStorageId,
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

    // Get image storage IDs for all images in the results
    const images: ResultsImageWithStorageId[] = payload.results.images.map(image => ({
      description: image.description,
      storageId: image.storageId,
    }));

    return {
      resultsModel: coerceResultsModel(payload.results.model),
      outputInstructions: payload.results.outputInstructions,
      customInstructions: payload.results.customInstructions,
      links: payload.results.links,
      images,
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

    // Get image storage IDs for all images in the results
    const images: ResultsImageWithStorageId[] = payload.results.images.map(image => ({
      description: image.description,
      storageId: image.storageId,
    }));

    return {
      resultsModel: coerceResultsModel(payload.results.model),
      outputInstructions: payload.results.outputInstructions,
      customInstructions: payload.results.customInstructions,
      links: payload.results.links,
      images,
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
