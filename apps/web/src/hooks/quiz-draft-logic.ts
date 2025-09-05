import type {
  PlanMatcherAIRouter,
  PlanMatcherProduct,
  QuizDraftPayload,
  QuizType,
  EligibilityAIRouter,
  EligibilityOutcome,
} from '@aery/types';

// Local type definitions based on the schemas from @aery/types
type EligibilityRule = {
  op: '=' | '!=' | '>' | '>=' | '<' | '<=' | 'in' | 'contains';
  value: string | number | string[];
  outcomeId?: string;
  shortCircuit?: boolean;
};

type EligibilityQuestionOverride = {
  questionId: string;
  rules: EligibilityRule[];
};

export type LogicSliceActions = {
  setQuizType: (quizType: QuizType) => void;
  resetLogicForQuizType: (quizType: QuizType) => void;
  setPlanMatcherProducts: (products: PlanMatcherProduct[]) => void;
  setPlanMatcherAIRouter: (router: PlanMatcherAIRouter) => void;
  // Eligibility
  setEligibilityOutcomes: (outcomes: EligibilityOutcome[]) => void;
  setEligibilityAIRouter: (router: EligibilityAIRouter) => void;
  // Eligibility question overrides
  upsertEligibilityOverride: (override: EligibilityQuestionOverride) => void;
  removeEligibilityOverride: (questionId: string) => void;
  addEligibilityRule: (questionId: string, rule: EligibilityRule) => void;
  updateEligibilityRule: (
    questionId: string,
    ruleIndex: number,
    patch: Partial<EligibilityRule>
  ) => void;
  removeEligibilityRule: (questionId: string, ruleIndex: number) => void;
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
      const baseL = d.L ?? {};
      const nextL =
        quizType === 'eligibility'
          ? {
              ...baseL,
              quizType,
              questionOverrides:
                (baseL as { questionOverrides?: EligibilityQuestionOverride[] })
                  .questionOverrides ?? [],
            }
          : { ...baseL, quizType };
      const nextDraft: QuizDraftPayload = {
        ...d,
        L: nextL,
      };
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
      const prevIds = new Set((currentL.outcomes ?? []).map(o => o.id));
      const nextIds = new Set(outcomes.map(o => o.id));
      const removed = new Set(Array.from(prevIds).filter(id => !nextIds.has(id)));

      // Clear option-level outcome references
      const nextQ = (d.Q ?? []).map(q => {
        if (q.type !== 'single' && q.type !== 'multi') return q;
        const options = (q.options ?? []).map(opt =>
          removed.has(opt.outcomeId ?? '') ? { ...opt, outcomeId: null } : opt
        );
        return { ...q, options } as typeof q;
      });

      // Clear rule-level outcome references
      const nextOverrides = (currentL.questionOverrides ?? []).map(o => ({
        ...o,
        rules: (o.rules ?? []).map(r =>
          removed.has((r as { outcomeId?: string }).outcomeId ?? '')
            ? { ...r, outcomeId: undefined }
            : r
        ),
      }));

      state.draft = {
        ...d,
        Q: nextQ,
        L: { ...currentL, outcomes, questionOverrides: nextOverrides },
      };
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
  upsertEligibilityOverride: override => {
    set(state => {
      const d = state.draft;
      const currentL = d?.L;
      if (!d || currentL?.quizType !== 'eligibility') return;
      const list = currentL.questionOverrides ?? [];
      const idx = list.findIndex(o => o.questionId === override.questionId);
      const merged =
        idx >= 0
          ? {
              ...list[idx]!,
              ...override,
              rules: override.rules ?? list[idx]!.rules,
            }
          : override;
      const next =
        idx >= 0
          ? list.map((o, i) => (i === idx ? merged : o))
          : [...list, merged];
      state.draft = {
        ...d,
        L: {
          ...currentL,
          questionOverrides: next,
        },
      };
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
  removeEligibilityOverride: questionId => {
    set(state => {
      const d = state.draft;
      const currentL = d?.L;
      if (!d || currentL?.quizType !== 'eligibility') return;
      const list = currentL.questionOverrides ?? [];
      const next = list.filter(o => o.questionId !== questionId);
      state.draft = {
        ...d,
        L: {
          ...currentL,
          questionOverrides: next,
        },
      };
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
  addEligibilityRule: (questionId, rule) => {
    set(state => {
      const d = state.draft;
      const currentL = d?.L;
      if (!d || currentL?.quizType !== 'eligibility') return;
      const list = currentL.questionOverrides ?? [];
      const idx = list.findIndex(o => o.questionId === questionId);
      const base = idx >= 0 ? list[idx]! : { questionId, rules: [] };
      const normalizedRule: EligibilityRule = {
        shortCircuit:
          (rule as { shortCircuit?: boolean }).shortCircuit ?? false,
        ...rule,
      };
      const rules: EligibilityRule[] = [...(base.rules ?? []), normalizedRule];
      const updated: EligibilityQuestionOverride = {
        ...base,
        rules,
      };
      const next =
        idx >= 0
          ? list.map((o, i) => (i === idx ? updated : o))
          : [...list, updated];
      state.draft = {
        ...d,
        L: {
          ...currentL,
          questionOverrides: next,
        },
      };
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
  updateEligibilityRule: (questionId, ruleIndex, patch) => {
    set(state => {
      const d = state.draft;
      const currentL = d?.L;
      if (!d || currentL?.quizType !== 'eligibility') return;
      const list = currentL.questionOverrides ?? [];
      const idx = list.findIndex(o => o.questionId === questionId);
      if (idx < 0) return;
      const base = list[idx]!;
      const rules: EligibilityRule[] = [
        ...(((base as EligibilityQuestionOverride).rules ??
          []) as EligibilityRule[]),
      ];
      if (ruleIndex < 0 || ruleIndex >= rules.length) return;
      const updatedRule: EligibilityRule = {
        ...rules[ruleIndex]!,
        ...(patch as Partial<EligibilityRule>),
      };
      rules[ruleIndex] = updatedRule;
      const updated: EligibilityQuestionOverride = { ...base, rules };
      const next = list.map((o, i) => (i === idx ? updated : o));
      state.draft = {
        ...d,
        L: {
          ...currentL,
          questionOverrides: next,
        },
      };
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
  removeEligibilityRule: (questionId, ruleIndex) => {
    set(state => {
      const d = state.draft;
      const currentL = d?.L;
      if (!d || currentL?.quizType !== 'eligibility') return;
      const list = currentL.questionOverrides ?? [];
      const idx = list.findIndex(o => o.questionId === questionId);
      if (idx < 0) return;
      const base = list[idx]!;
      const rules: EligibilityRule[] = (base.rules ?? []).filter(
        (_, i) => i !== ruleIndex
      );
      const next =
        (rules?.length ?? 0) === 0
          ? list.filter((_, i) => i !== idx)
          : list.map((o, i) =>
              i === idx
                ? ({ ...base, rules } as EligibilityQuestionOverride)
                : o
            );
      state.draft = {
        ...d,
        L: {
          ...currentL,
          questionOverrides: next,
        },
      };
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
})) satisfies CreateLogicSlice;
