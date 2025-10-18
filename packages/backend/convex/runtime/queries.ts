import { QuizReleasePayloadSchema, validateReleasePayload } from '@aery/types';
import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import type { QueryCtx } from '../_generated/server';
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
