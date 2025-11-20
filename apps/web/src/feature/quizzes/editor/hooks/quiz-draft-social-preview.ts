import type { Id } from '@aery/backend/_generated/dataModel';
import type { QuizDraftPayload, SocialPreviewConfig } from '@aery/types';
import type { SliceSet, SliceStoreBase } from '@/feature/quizzes/editor/hooks/quiz-draft-shared';
import { mutateDraft } from '@/feature/quizzes/editor/hooks/quiz-draft-shared';

export type SocialPreviewSliceActions = {
  setSocialPreviewImage: (imageStorageId: Id<'_storage'> | null) => void;
};

export const createSocialPreviewSlice = <TState extends SliceStoreBase>(
  set: SliceSet<TState>
): SocialPreviewSliceActions => {
  const updateSocialPreview = (patch: Partial<SocialPreviewConfig>) => {
    mutateDraft(set, (_state, draft) => {
      const current: SocialPreviewConfig = draft.C?.socialPreview ?? {};
      const next: SocialPreviewConfig = {
        ...current,
        ...patch,
      };

      const nextConfig: QuizDraftPayload['C'] = {
        ...(draft.C ?? {}),
        socialPreview: next,
      };

      draft.C = nextConfig;
    });
  };

  return {
    setSocialPreviewImage: imageStorageId =>
      updateSocialPreview({ ogImage: imageStorageId ? { storageId: imageStorageId } : undefined }),
  };
};
