import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { useMemo } from 'react';
import type { Question } from '@aery/types';
import { useCanvasStore } from '@/hooks/use-canvas-store';
import type { CoreSliceActions, CoreSliceState } from '@/hooks/quiz-draft-core';
import { createCoreSlice } from '@/hooks/quiz-draft-core';
import type { QuestionsSliceActions } from '@/hooks/quiz-draft-questions';
import { createQuestionsSlice } from '@/hooks/quiz-draft-questions';
import type { LeadSliceActions } from '@/hooks/quiz-draft-lead';
import { createLeadSlice } from '@/hooks/quiz-draft-lead';
import type { LogicSliceActions } from '@/hooks/quiz-draft-logic';
import { createLogicSlice } from '@/hooks/quiz-draft-logic';
import type { SliceGet, SliceSet } from '@/hooks/quiz-draft-shared';

export type DraftStoreState = CoreSliceState;
export type DraftStoreActions = CoreSliceActions &
  QuestionsSliceActions &
  LeadSliceActions &
  LogicSliceActions;

type DraftStore = DraftStoreState & DraftStoreActions;

export const useQuizDraftStore = create<DraftStore>()(
  immer<DraftStore>((set, get) => ({
    // Narrow once to avoid repeated casts
    ...(() => {
      const S = set as SliceSet<DraftStore>;
      const G = get as SliceGet<DraftStore>;
      return {
        ...createCoreSlice(S, G),
        ...createQuestionsSlice<DraftStore>(S, G),
        ...createLeadSlice(S),
        ...createLogicSlice(S),
      };
    })(),
  }))
);

// Derived selector: memoized selected question combining canvas + draft stores
export function useSelectedQuestion(): Question | null {
  const questions = useQuizDraftStore(s => s.draft?.Q ?? []);
  const selectedId = useCanvasStore(s => s.selectedQuestionId);
  return useMemo(
    () => questions.find(q => q.id === selectedId) ?? null,
    [questions, selectedId]
  );
}
