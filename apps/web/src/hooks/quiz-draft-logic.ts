import type {
  PlanMatcherAIRouter,
  PlanMatcherProduct,
  QuizDraftPayload,
  QuizType,
} from '@aery/types';

export type LogicSliceActions = {
  setQuizType: (quizType: QuizType) => void;
  resetLogicForQuizType: (quizType: QuizType) => void;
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
      const current = d.L?.quizType;
      if (current === quizType) return;
      // Only set the type flag; caller may reset fully via resetLogicForQuizType.
      const nextL = { ...(d.L ?? {}), quizType } as QuizDraftPayload['L'];
      state.draft = { ...d, L: nextL } as QuizDraftPayload;
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
  resetLogicForQuizType: quizType => {
    set(state => {
      const d = state.draft;
      if (!d) return;
      let nextL: QuizDraftPayload['L'];
      if (quizType === 'product-plan-matcher') {
        nextL = {
          // Casting to the draft union; fields will be validated at publish.
          quizType: 'product-plan-matcher',
          products: [],
          aiRouter: { mode: 'default' },
        } as unknown as QuizDraftPayload['L'];
      } else if (quizType === 'assessment-benchmark') {
        nextL = {
          quizType: 'assessment-benchmark',
        } as unknown as QuizDraftPayload['L'];
      } else {
        // For not-yet-implemented types, preserve the discriminant only.
        nextL = { quizType } as unknown as QuizDraftPayload['L'];
      }
      state.draft = { ...d, L: nextL } as QuizDraftPayload;
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
  setPlanMatcherProducts: products => {
    set(state => {
      const d = state.draft;
      if (!d || d.L?.quizType !== 'product-plan-matcher') return;
      const nextL = { ...(d.L ?? {}), products };
      state.draft = { ...d, L: nextL };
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
