import type { QuizDraftPayload, QuizTheme } from '@aery/types';
import { DEFAULT_QUIZ_THEME } from '@aery/types';
import type {
  SliceSet,
  SliceStoreBase,
} from '@/feature/quizzes/editor/hooks/quiz-draft-shared';
import { mutateDraft } from '@/feature/quizzes/editor/hooks/quiz-draft-shared';

export type ThemeSliceActions = {
  setTheme: (next: Partial<QuizTheme>) => void;
  setThemePrimary: (hex: string) => void;
  setThemeText: (hex: string) => void;
  setThemeBackground: (hex: string) => void;
  setThemeFontFamily: (family: string) => void;
  setThemeFontScale: (scale: QuizTheme['fontScale']) => void;
  setThemeSpaceScale: (scale: number[]) => void;
  setThemeRadius: (radius: QuizTheme['radius']) => void;
  resetTheme: () => void;
};

export const createThemeSlice = <TState extends SliceStoreBase>(
  set: SliceSet<TState>
): ThemeSliceActions => {
  const updateTheme = (patch: Partial<QuizTheme>): void => {
    mutateDraft(set, (_, draft) => {
      const prev = (draft.C?.theme ?? DEFAULT_QUIZ_THEME) as QuizTheme;
      const next: QuizTheme = { ...prev, ...patch };
      draft.C = { ...(draft.C ?? {}), theme: next } as QuizDraftPayload['C'];
    });
  };

  return {
    setTheme: patch => updateTheme(patch),
    setThemePrimary: hex => updateTheme({ primaryColor: hex }),
    setThemeText: hex => updateTheme({ textColor: hex }),
    setThemeBackground: hex => updateTheme({ backgroundColor: hex }),
    setThemeFontFamily: family => updateTheme({ fontFamily: family }),
    setThemeFontScale: scale => updateTheme({ fontScale: scale }),
    setThemeSpaceScale: scale => updateTheme({ spaceScale: scale }),
    setThemeRadius: radius => updateTheme({ radius }),
    resetTheme: () => {
      mutateDraft(set, (_state, draft) => {
        draft.C = {
          ...(draft.C ?? {}),
          theme: DEFAULT_QUIZ_THEME,
        } as QuizDraftPayload['C'];
      });
    },
  };
};
