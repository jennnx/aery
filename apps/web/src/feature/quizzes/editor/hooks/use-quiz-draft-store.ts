/// <reference types="vite/client" />

import type { QuestionDraft } from '@aery/types';
import { useMemo } from 'react';
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { BusinessLogoSliceActions } from '@/feature/quizzes/editor/hooks/quiz-draft-business-logo';
import { createBusinessLogoSlice } from '@/feature/quizzes/editor/hooks/quiz-draft-business-logo';
import type {
  CoreSliceActions,
  CoreSliceState,
} from '@/feature/quizzes/editor/hooks/quiz-draft-core';
import { createCoreSlice } from '@/feature/quizzes/editor/hooks/quiz-draft-core';
import type { ExitIntentTeaserSliceActions } from '@/feature/quizzes/editor/hooks/quiz-draft-exit-intent-teaser';
import { createExitIntentTeaserSlice } from '@/feature/quizzes/editor/hooks/quiz-draft-exit-intent-teaser';
import type { LeadsSliceActions } from '@/feature/quizzes/editor/hooks/quiz-draft-leads';
import { createLeadsSlice } from '@/feature/quizzes/editor/hooks/quiz-draft-leads';
import type { QuestionsSliceActions } from '@/feature/quizzes/editor/hooks/quiz-draft-questions';
import { createQuestionsSlice } from '@/feature/quizzes/editor/hooks/quiz-draft-questions';
import type { ResultsSliceActions } from '@/feature/quizzes/editor/hooks/quiz-draft-results';
import { createResultsSlice } from '@/feature/quizzes/editor/hooks/quiz-draft-results';
import type { SliceGet, SliceSet } from '@/feature/quizzes/editor/hooks/quiz-draft-shared';
import type { SocialPreviewSliceActions } from '@/feature/quizzes/editor/hooks/quiz-draft-social-preview';
import { createSocialPreviewSlice } from '@/feature/quizzes/editor/hooks/quiz-draft-social-preview';
import type { ThemeSliceActions } from '@/feature/quizzes/editor/hooks/quiz-draft-theme';
import { createThemeSlice } from '@/feature/quizzes/editor/hooks/quiz-draft-theme';
import type { WelcomeSliceActions } from '@/feature/quizzes/editor/hooks/quiz-draft-welcome';
import { createWelcomeSlice } from '@/feature/quizzes/editor/hooks/quiz-draft-welcome';
import { useEditorStore } from '@/feature/quizzes/editor/hooks/use-editor-store';

export type DraftStoreState = CoreSliceState;
export type DraftStoreActions = CoreSliceActions &
  QuestionsSliceActions &
  ResultsSliceActions &
  ThemeSliceActions &
  WelcomeSliceActions &
  BusinessLogoSliceActions &
  SocialPreviewSliceActions &
  ExitIntentTeaserSliceActions &
  LeadsSliceActions & {
    // Enhanced actions that coordinate between slices
    removeQuestionWithCleanup: (questionId: string) => string | null;
  };

type DraftStore = DraftStoreState & DraftStoreActions;

// Dev-only HMR persistence types for Vite. Persist only data, not actions.
declare global {
  interface ImportMetaHot {
    // Provide strongly typed hot.data field
    data: {
      __quizDraftStoreData__?: Pick<
        DraftStoreState,
        'quizId' | 'draftId' | 'draft' | 'dirty' | 'lastSavedAt'
      >;
      // Allow other fields set by Vite/plugins
      [key: string]: unknown;
    };
    // Overload to provide strongly typed data passed to dispose callback
    dispose(
      cb: (data: {
        __quizDraftStoreData__?: Pick<
          DraftStoreState,
          'quizId' | 'draftId' | 'draft' | 'dirty' | 'lastSavedAt'
        >;
        [key: string]: unknown;
      }) => void
    ): void;
  }
}

export const useQuizDraftStore = create<DraftStore>()(
  immer<DraftStore>((set, get) => ({
    // Narrow once to avoid repeated casts
    ...(() => {
      const S = set as SliceSet<DraftStore>;
      const G = get as SliceGet<DraftStore>;
      const slices = {
        ...createCoreSlice(S, G),
        ...createQuestionsSlice<DraftStore>(S, G),
        ...createResultsSlice(S),
        ...createThemeSlice(S),
        ...createWelcomeSlice(S),
        ...createBusinessLogoSlice<DraftStore>(S),
        ...createSocialPreviewSlice<DraftStore>(S),
        ...createExitIntentTeaserSlice<DraftStore>(S),
        ...createLeadsSlice(S),
      };
      return {
        ...slices,
        // Enhanced action that coordinates question removal with cleanup
        removeQuestionWithCleanup: (questionId: string) => {
          const removedId = slices.removeQuestion(questionId);
          if (removedId) {
            // Clear editor selection if it matches the removed question
            useEditorStore.getState().clearSelectionIfMatches(removedId);
          }
          return removedId;
        },
      };
    })(),
  }))
);

// Dev-only: HMR persistence of store DATA to avoid state loss on save.
if (process.env.NODE_ENV !== 'production' && import.meta.hot?.data) {
  const saved = import.meta.hot.data.__quizDraftStoreData__;
  if (saved) {
    // Merge persisted data into fresh store while preserving latest actions.
    useQuizDraftStore.setState((state: DraftStore) => ({
      ...state,
      ...saved,
      status: 'idle',
      error: undefined,
    }));
  }
  import.meta.hot.dispose(data => {
    const { quizId, draftId, draft, dirty, lastSavedAt } = useQuizDraftStore.getState();
    data.__quizDraftStoreData__ = { quizId, draftId, draft, dirty, lastSavedAt };
  });
}

// Derived selector: memoized selected question combining editor + draft stores
export function useSelectedQuestion(): {
  question: QuestionDraft;
  index: number;
} | null {
  const questions = useQuizDraftStore(s => s.draft?.Q ?? []);
  const selectedId = useEditorStore(s => s.selectedQuestionId);
  const selectedWelcome = useEditorStore(s => s.selectedWelcome);
  return useMemo(() => {
    if (selectedWelcome) return null;
    const selectedIndex = questions.findIndex((q: QuestionDraft) => q.id === selectedId);
    if (selectedIndex === -1) return null;
    return {
      question: questions[selectedIndex] as QuestionDraft,
      index: selectedIndex,
    };
  }, [questions, selectedId, selectedWelcome]);
}
