import type { Id } from '@aery/backend/_generated/dataModel';
import type { ExitIntentTeaserDraft } from '@aery/types';
import type { SliceSet, SliceStoreBase } from '@/feature/quizzes/editor/hooks/quiz-draft-shared';
import { mutateDraft } from '@/feature/quizzes/editor/hooks/quiz-draft-shared';

export type ExitIntentTeaserSliceActions = {
  setExitIntentTeaser: (config: Partial<ExitIntentTeaserDraft>) => void;
  setExitIntentTeaserImage: (imageStorageId: Id<'_storage'> | null) => void;
};

export const createExitIntentTeaserSlice = <TState extends SliceStoreBase>(
  set: SliceSet<TState>
): ExitIntentTeaserSliceActions => {
  const updateExitIntentTeaser = (patch: Partial<ExitIntentTeaserDraft>) => {
    mutateDraft(set, (_state, draft) => {
      const current = draft.C?.exitIntentTeaser ?? { layout: 'text-only' as const };
      draft.C = {
        ...(draft.C ?? {}),
        exitIntentTeaser: {
          ...current,
          ...patch,
        },
      };
    });
  };

  return {
    setExitIntentTeaser: updateExitIntentTeaser,
    setExitIntentTeaserImage: imageStorageId =>
      updateExitIntentTeaser({
        imageStorageId: imageStorageId ?? undefined,
      }),
  };
};
