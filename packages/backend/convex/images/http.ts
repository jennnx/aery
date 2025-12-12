import type { Id } from '../_generated/dataModel';
import type { ActionCtx } from '../_generated/server';
import { httpAction } from '../_generated/server';
import { cors } from '../utils/cors';

/**
 * HTTP endpoint to retrieve files/images from Convex storage
 * Used as a direct alternative to the Vercel proxy method
 */
export const getImage = httpAction(async (ctx: ActionCtx, request: Request) => {
  const { searchParams } = new URL(request.url);
  const storageIdParam = searchParams.get('storageId');

  if (!storageIdParam) {
    return new Response('Missing storageId parameter', { status: 400 });
  }

  // Cast to storage ID type - Convex will validate when accessing storage
  const storageId = storageIdParam as Id<'_storage'>;

  // Retrieve blob from storage (returns null if not found or invalid)
  const blob = await ctx.storage.get(storageId);

  if (blob === null) {
    return new Response('File not found', { status: 404 });
  }

  // Determine content type from blob (default to image/webp for images)
  const contentType = blob.type || 'image/webp';

  // Set cache headers for CDN caching (1 year immutable)
  const ONE_YEAR = 60 * 60 * 24 * 365;
  const headers = cors(
    new Headers({
      // let browsers cache aggressively
      'Cache-Control': `public, max-age=${ONE_YEAR}, immutable`,
      'CDN-Cache-Control': `public, max-age=${ONE_YEAR}`,
      'Vercel-CDN-Cache-Control': `public, max-age=${ONE_YEAR}`,
      'Content-Type': contentType,
    }),
    request
  );

  return new Response(blob, {
    status: 200,
    headers,
  });
});
