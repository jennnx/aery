import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { useMemo } from 'react';
import type { Question } from '@aery/types';
import { useCanvasStore } from '@/hooks/use-canvas-store';
import type { CoreSliceActions, CoreSliceState } from '@/hooks/quiz-draft-core';
import { createCoreSlice } from '@/hooks/quiz-draft-core';
import type { QuestionsSliceActions } from '@/hooks/quiz-draft-questions';
import { createQuestionsSlice } from '@/hooks/quiz-draft-questions';
import type { LeadGateSliceActions } from '@/hooks/quiz-draft-leadgate';
import { createLeadGateSlice } from '@/hooks/quiz-draft-leadgate';
import type { LogicSliceActions } from '@/hooks/quiz-draft-logic';
import { createLogicSlice } from '@/hooks/quiz-draft-logic';

export { storageKey } from '@/lib/draft-storage';

export type DraftStoreState = CoreSliceState;
export type DraftStoreActions = CoreSliceActions &
  QuestionsSliceActions &
  LeadGateSliceActions &
  LogicSliceActions;

type DraftStore = DraftStoreState & DraftStoreActions;

type SliceSet<State> = (fn: (state: State) => void) => void;

type SliceGet<State> = () => State;

export const useQuizDraftStore = create<DraftStore>()(
  immer<DraftStore>((set, get) => ({
    ...createCoreSlice(
      set as SliceSet<DraftStore>,
      get as SliceGet<DraftStore>
    ),
    ...createQuestionsSlice(
      set as SliceSet<DraftStore>,
      get as SliceGet<DraftStore>
    ),
    ...createLeadGateSlice(
      set as SliceSet<DraftStore>,
      get as SliceGet<DraftStore>
    ),
    ...createLogicSlice(
      set as SliceSet<DraftStore>,
      get as SliceGet<DraftStore>
    ),
  }))
);

// Derived selector: memoized selected question combining canvas + draft stores
export function useSelectedQuestion(): Question | null {
  const draft = useQuizDraftStore(s => s.draft);
  const selectedId = useCanvasStore(s => s.selectedQuestionId);
  return useMemo(
    () => (draft?.Q ?? []).find(q => q.id === selectedId) ?? null,
    [draft, selectedId]
  );
}
