import type {
  PlanMatcherAIRouter,
  PlanMatcherProduct,
  QuizDraftPayload,
  QuizType,
  EligibilityAIRouter,
  EligibilityOutcome,
  AssessmentBenchmarkLogic,
  AssessmentBenchmarkBenchmark,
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
  // Assessment / Benchmark
  addBenchmark: () => void;
  updateBenchmark: (
    id: string,
    changes: Omit<Partial<AssessmentBenchmarkBenchmark>, 'id'>
  ) => void;
  removeBenchmark: (id: string) => void;
  assignQuestionToBenchmark: (benchmarkId: string, questionId: string) => void;
  setSynthesisPrompt: (prompt: string) => void;
  setOutputTemplate: (template: AssessmentBenchmarkLogic['outputTemplate']) => void;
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
            ? {
                ...d,
                L: {
                  quizType: 'assessment-benchmark',
                  outputTemplate: 'scorecard-table',
                } as unknown as AssessmentBenchmarkLogic,
              }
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
  // ===== Assessment / Benchmark actions =====
  addBenchmark: () => {
    set(state => {
      const d = state.draft;
      if (!d || (d.L?.quizType ?? '') !== 'assessment-benchmark') return;
      type AssessmentBenchmarkLDraft = Extract<
        QuizDraftPayload['L'],
        { quizType: 'assessment-benchmark' }
      >;
      const L = d.L as AssessmentBenchmarkLDraft;
      const bms = Array.isArray(L.benchmarks)
        ? (L.benchmarks as AssessmentBenchmarkBenchmark[])
        : [];
      if (bms.length >= 8) return; // enforce UI limit
      const id =
        typeof globalThis !== 'undefined' &&
        typeof (globalThis as unknown as { crypto?: { randomUUID?: () => string } }).crypto
          ?.randomUUID === 'function'
          ? ((globalThis as unknown as { crypto: { randomUUID: () => string } }).crypto.randomUUID())
          : `bm_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const next: AssessmentBenchmarkBenchmark = {
        id,
        name: '',
        description: '',
        associatedQuestions: [],
        scoringRange: { min: 0, max: 10 },
        rubric: { mode: 'default' },
      };
      state.draft = {
        ...d,
        L: {
          ...L,
          quizType: 'assessment-benchmark',
          benchmarks: [...bms, next],
          outputTemplate: (L.outputTemplate ?? 'scorecard-table') as AssessmentBenchmarkLogic['outputTemplate'],
        },
      } as QuizDraftPayload;
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
  updateBenchmark: (id, changes) => {
    set(state => {
      const d = state.draft;
      if (!d || d.L?.quizType !== 'assessment-benchmark') return;
      type AssessmentBenchmarkLDraft = Extract<
        QuizDraftPayload['L'],
        { quizType: 'assessment-benchmark' }
      >;
      const L = d.L as AssessmentBenchmarkLDraft;
      const bms = (L.benchmarks ?? []) as AssessmentBenchmarkBenchmark[];
      const { id: _ignored, ...safe } = changes as Partial<AssessmentBenchmarkBenchmark>;
      const next = bms.map(b => (b.id === id ? { ...b, ...safe } : b));
      state.draft = { ...d, L: { ...L, benchmarks: next } } as QuizDraftPayload;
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
  removeBenchmark: id => {
    set(state => {
      const d = state.draft;
      if (!d || d.L?.quizType !== 'assessment-benchmark') return;
      type AssessmentBenchmarkLDraft = Extract<
        QuizDraftPayload['L'],
        { quizType: 'assessment-benchmark' }
      >;
      const L = d.L as AssessmentBenchmarkLDraft;
      const bms = (L.benchmarks ?? []) as AssessmentBenchmarkBenchmark[];
      const next = bms.filter(b => b.id !== id);
      state.draft = { ...d, L: { ...L, benchmarks: next } } as QuizDraftPayload;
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
  assignQuestionToBenchmark: (benchmarkId, questionId) => {
    set(state => {
      const d = state.draft;
      if (!d || d.L?.quizType !== 'assessment-benchmark') return;
      type AssessmentBenchmarkLDraft = Extract<
        QuizDraftPayload['L'],
        { quizType: 'assessment-benchmark' }
      >;
      const L = d.L as AssessmentBenchmarkLDraft;
      const bms = (L.benchmarks ?? []) as AssessmentBenchmarkBenchmark[];
      const next = bms.map(b => {
        if (b.id !== benchmarkId) return b;
        const setIds = new Set<string>(b.associatedQuestions ?? []);
        if (setIds.has(questionId)) setIds.delete(questionId);
        else setIds.add(questionId);
        return { ...b, associatedQuestions: Array.from(setIds) };
      });
      state.draft = { ...d, L: { ...L, benchmarks: next } } as QuizDraftPayload;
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
  setSynthesisPrompt: prompt => {
    set(state => {
      const d = state.draft;
      if (!d || d.L?.quizType !== 'assessment-benchmark') return;
      type AssessmentBenchmarkLDraft = Extract<
        QuizDraftPayload['L'],
        { quizType: 'assessment-benchmark' }
      >;
      const L = d.L as AssessmentBenchmarkLDraft;
      state.draft = { ...d, L: { ...L, synthesisPrompt: prompt } } as QuizDraftPayload;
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
  setOutputTemplate: template => {
    set(state => {
      const d = state.draft;
      if (!d || d.L?.quizType !== 'assessment-benchmark') return;
      type AssessmentBenchmarkLDraft = Extract<
        QuizDraftPayload['L'],
        { quizType: 'assessment-benchmark' }
      >;
      const L = d.L as AssessmentBenchmarkLDraft;
      state.draft = { ...d, L: { ...L, outputTemplate: template } } as QuizDraftPayload;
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
