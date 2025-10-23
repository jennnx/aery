import type { Id } from '@aery/backend/_generated/dataModel';
import type { BusinessLogoDraft, BusinessLogoPlacement, QuizDraftPayload } from '@aery/types';
import type { SliceSet, SliceStoreBase } from './quiz-draft-shared';
import { mutateDraft } from './quiz-draft-shared';

export type BusinessLogoSliceActions = {
  setBusinessLogoEnabled: (enabled: boolean) => void;
  setBusinessLogoPlacement: (placement: BusinessLogoPlacement) => void;
  setBusinessLogoImage: (imageStorageId: Id<'_storage'> | null) => void;
};

export const createBusinessLogoSlice = <TState extends SliceStoreBase>(
  set: SliceSet<TState>
): BusinessLogoSliceActions => {
  const updateBusinessLogo = (patch: Partial<BusinessLogoDraft>) => {
    mutateDraft(set, (_state, draft) => {
      const current = draft.C?.businessLogo ?? { enabled: false, placement: 'top-left' as const };
      const next: BusinessLogoDraft = { ...current, ...patch };

      draft.C = {
        ...(draft.C ?? {}),
        businessLogo: next,
      } as QuizDraftPayload['C'];
    });
  };

  return {
    setBusinessLogoEnabled: enabled => updateBusinessLogo({ enabled }),
    setBusinessLogoPlacement: placement => updateBusinessLogo({ placement }),
    setBusinessLogoImage: imageStorageId =>
      updateBusinessLogo({ imageStorageId: imageStorageId ?? undefined }),
  };
};
