import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { useMemo } from 'react';
import type { Question } from '@aery/types';
import { useEditorStore } from '@/hooks/use-editor-store';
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

// Derived selector: memoized selected question combining editor + draft stores
export function useSelectedQuestion(): {
  question: Question;
  index: number;
} | null {
  const questions = useQuizDraftStore(s => s.draft?.Q ?? []);
  const selectedId = useEditorStore(s => s.selectedQuestionId);
  return useMemo(() => {
    const selectedIndex = questions.findIndex(q => q.id === selectedId);
    if (selectedIndex === -1) return null;
    return { question: questions[selectedIndex]!, index: selectedIndex };
  }, [questions, selectedId]);
}
