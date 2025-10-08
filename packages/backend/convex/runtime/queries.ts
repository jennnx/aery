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
    if (!quiz || !quiz.activeReleaseId) return null;

    // Load active release payload
    const releaseId = quiz.activeReleaseId;
    const release = await ctx.db.get(releaseId);
    if (!release) return null;
    const validation = validateReleasePayload(release.payload);
    if (!validation.ok) return null;

    const payload = QuizReleasePayloadSchema.parse(release.payload);
    let assistantLogoUrl: string | undefined = undefined;
    let welcomeImageUrl: string | undefined = undefined;
    try {
      // Get assistant logo if type is 'image'
      const assistantLogoStorageId = payload.C?.assistantLogo?.imageStorageId;
      if (
        assistantLogoStorageId &&
        payload.C?.assistantLogo?.type === 'image'
      ) {
        const url = await ctx.storage.getUrl(assistantLogoStorageId);
        if (url) {
          assistantLogoUrl = url;
        }
      }
      const welcomeImageId = payload.C.welcome.image?.storageId;
      if (welcomeImageId) {
        const imageUrl = await ctx.storage.getUrl(welcomeImageId);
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
