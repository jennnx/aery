import type { Id } from '@aery/backend/_generated/dataModel';
import { storageIdToImageUrl } from '@aery/ui/lib/image-processing';

/**
 * Convert a storage ID to the CDN image URL format: /_image/{storageId}
 * This will be rewritten by Vercel to the Convex HTTP endpoint
 */
export const useStorageUrl = (storageId: Id<'_storage'> | null | undefined) => {
  return storageIdToImageUrl(storageId ?? null);
};
