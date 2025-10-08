import type {
  QuizDraftPayload,
  WelcomeScreenConfig,
  WelcomeScreenImage,
} from '@aery/types';
import type {
  SliceSet,
  SliceStoreBase,
} from '@/feature/quizzes/editor/hooks/quiz-draft-shared';
import { mutateDraft } from '@/feature/quizzes/editor/hooks/quiz-draft-shared';
import { getWelcomeConfig } from '@/lib/quiz-welcome-utils';

export type WelcomeSliceActions = {
  setWelcomeEnabled: (enabled: boolean) => void;
  setWelcomeLayout: (layout: WelcomeScreenConfig['layout']) => void;
  setWelcomeTitle: (title: string) => void;
  setWelcomeSubtitle: (subtitle: string) => void;
  setWelcomeCtaLabel: (label: string) => void;
  setWelcomeImage: (image: WelcomeScreenImage | null) => void;
  setWelcomeImageFit: (fit: WelcomeScreenImage['objectFit']) => void;
};

export const createWelcomeSlice = <TState extends SliceStoreBase>(
  set: SliceSet<TState>
): WelcomeSliceActions => {
  const updateWelcome = (
    updater:
      | Partial<WelcomeScreenConfig>
      | ((prev: WelcomeScreenConfig) => Partial<WelcomeScreenConfig>)
  ) => {
    mutateDraft(set, (_state, draft) => {
      const prev = getWelcomeConfig(draft);
      const patch =
        typeof updater === 'function'
          ? (
              updater as (
                p: WelcomeScreenConfig
              ) => Partial<WelcomeScreenConfig>
            )(prev)
          : updater;
      const next: WelcomeScreenConfig = {
        ...prev,
        ...patch,
      };
      draft.C = {
        ...(draft.C ?? {}),
        welcome: next,
      } as QuizDraftPayload['C'];
    });
  };

  return {
    setWelcomeEnabled: enabled => updateWelcome({ enabled }),
    setWelcomeLayout: layout =>
      updateWelcome(prev => ({
        layout,
        image: layout === 'split' ? prev.image : null,
      })),
    setWelcomeTitle: title => updateWelcome({ title }),
    setWelcomeSubtitle: subtitle => updateWelcome({ subtitle }),
    setWelcomeCtaLabel: label => updateWelcome({ ctaLabel: label }),
    setWelcomeImage: image =>
      updateWelcome(prev => ({
        image: prev.layout === 'split' ? image : null,
      })),
    setWelcomeImageFit: fit =>
      updateWelcome(prev => ({
        image: prev.image ? { ...prev.image, objectFit: fit } : prev.image,
      })),
  };
};
