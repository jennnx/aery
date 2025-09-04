import type { QuizDraftPayload, QuizType } from '@aery/types';

export type LogicSliceActions = {
  setQuizType: (quizType: QuizType) => void;
};

type DraftShape = {
  draft: QuizDraftPayload | null;
  dirty: boolean;
  status: string;
  error?: string;
};

export type CreateLogicSlice = (
  set: (fn: (state: DraftShape) => void) => void
) => LogicSliceActions;

export const createLogicSlice = (set => ({
  setQuizType: quizType => {
    set(state => {
      const d = state.draft;
      if (!d) return;
      const current = d.L?.quizType ?? d.metadata?.quizType;
      if (current === quizType) return;
      const nextL = { ...(d.L ?? {}), quizType };
      const nextMetadata = { ...(d.metadata ?? {}), quizType };
      state.draft = {
        ...d,
        L: nextL,
        metadata: nextMetadata,
      } as QuizDraftPayload;
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
})) satisfies CreateLogicSlice;
