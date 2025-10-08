import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { rewriteStorageUrlForCdn } from '@aery/ui/lib/image-processing';
import { useQuery } from 'convex/react';

export const useStorageUrl = (storageId: Id<'_storage'> | null | undefined) => {
  const url = useQuery(api.files.getUrl, {
    storageId: storageId ?? null,
  });
  return rewriteStorageUrlForCdn(url);
};
