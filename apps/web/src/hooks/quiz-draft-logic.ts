import type {
  PlanMatcherAIRouter,
  PlanMatcherProduct,
  QuizDraftPayload,
  QuizType,
  EligibilityAIRouter,
  EligibilityOutcome,
} from '@aery/types';

export type LogicSliceActions = {
  setQuizType: (quizType: QuizType) => void;
  resetLogicForQuizType: (quizType: QuizType) => void;
  setPlanMatcherProducts: (products: PlanMatcherProduct[]) => void;
  setPlanMatcherAIRouter: (router: PlanMatcherAIRouter) => void;
  // Eligibility
  setEligibilityOutcomes: (outcomes: EligibilityOutcome[]) => void;
  setEligibilityAIRouter: (router: EligibilityAIRouter) => void;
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
      const nextDraft: QuizDraftPayload = { ...d, L: { ...(d.L ?? {}), quizType } };
      state.draft = nextDraft;
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
  resetLogicForQuizType: quizType => {
    set(state => {
      const d = state.draft;
      if (!d) return;
      const nextDraft: QuizDraftPayload =
        quizType === 'product-plan-matcher'
          ? {
              ...d,
              L: {
                quizType: 'product-plan-matcher',
                products: [],
                aiRouter: { mode: 'default' },
              },
            }
          : quizType === 'assessment-benchmark'
            ? { ...d, L: { quizType: 'assessment-benchmark' } }
            : quizType === 'eligibility'
              ? {
                  ...d,
                  L: {
                    quizType: 'eligibility',
                    outcomes: [
                      { id: 'eligible', name: 'Eligible' },
                      { id: 'ineligible', name: 'Ineligible' },
                    ],
                    aiRouter: { mode: 'default' },
                    questionOverrides: [],
                  },
                }
              : { ...d, L: { quizType } };
      state.draft = nextDraft;
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
  setPlanMatcherProducts: products => {
    set(state => {
      const d = state.draft;
      const currentL = d?.L;
      if (!d || currentL?.quizType !== 'product-plan-matcher') return;
      state.draft = { ...d, L: { ...currentL, products } };
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
  setPlanMatcherAIRouter: router => {
    set(state => {
      const d = state.draft;
      const currentL = d?.L;
      if (!d || currentL?.quizType !== 'product-plan-matcher') return;
      state.draft = { ...d, L: { ...currentL, aiRouter: router } };
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
  setEligibilityOutcomes: outcomes => {
    set(state => {
      const d = state.draft;
      const currentL = d?.L;
      if (!d || currentL?.quizType !== 'eligibility') return;
      state.draft = { ...d, L: { ...currentL, outcomes } };
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
  setEligibilityAIRouter: router => {
    set(state => {
      const d = state.draft;
      const currentL = d?.L;
      if (!d || currentL?.quizType !== 'eligibility') return;
      state.draft = { ...d, L: { ...currentL, aiRouter: router } };
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
})) satisfies CreateLogicSlice;
