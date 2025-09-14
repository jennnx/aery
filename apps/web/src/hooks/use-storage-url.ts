import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { useQuery } from 'convex/react';

export const useStorageUrl = (storageId: Id<'_storage'> | null | undefined) => {
  return useQuery(api.files.getUrl, {
    storageId: storageId ?? null,
  });
};
