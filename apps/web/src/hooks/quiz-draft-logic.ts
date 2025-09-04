import type {
  PlanMatcherAIRouter,
  PlanMatcherProduct,
  QuizDraftPayload,
  QuizType,
} from '@aery/types';

export type LogicSliceActions = {
  setQuizType: (quizType: QuizType) => void;
  setPlanMatcherProducts: (products: PlanMatcherProduct[]) => void;
  setPlanMatcherAIRouter: (router: PlanMatcherAIRouter) => void;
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
      const nextL = {
        ...(d.L ?? {}),
        quizType,
      } as unknown as QuizDraftPayload['L'];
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
  setPlanMatcherProducts: products => {
    set(state => {
      const d = state.draft;
      if (!d || d.L?.quizType !== 'product-plan-matcher') return;
      const nextL = { ...(d.L ?? {}), products } as QuizDraftPayload['L'];
      state.draft = { ...d, L: nextL } as QuizDraftPayload;
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
  setPlanMatcherAIRouter: router => {
    set(state => {
      const d = state.draft;
      if (!d || d.L?.quizType !== 'product-plan-matcher') return;
      const nextL = {
        ...(d.L ?? {}),
        aiRouter: router,
      } as QuizDraftPayload['L'];
      state.draft = { ...d, L: nextL } as QuizDraftPayload;
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
})) satisfies CreateLogicSlice;
