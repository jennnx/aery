import { nanoid } from 'nanoid';
import type {
  PlanMatcherAIRouter,
  PlanMatcherProduct,
  QuizDraftPayload,
  QuizType,
  EligibilityAIRouter,
  EligibilityOutcome,
  EligibilityQuestionOverride,
  EligibilityQuestionOverrideRule,
  AssessmentBenchmarkLogic,
  AssessmentBenchmarkBenchmark,
} from '@aery/types';
import { LogicDraftSchema } from '@aery/types';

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
  updateBenchmark: (benchmark: AssessmentBenchmarkBenchmark) => void;
  removeBenchmark: (id: string) => void;
  assignQuestionToBenchmark: (benchmarkId: string, questionId: string) => void;
  setSynthesisPrompt: (prompt: string) => void;
  setOutputTemplate: (
    template: AssessmentBenchmarkLogic['outputTemplate']
  ) => void;
  // Eligibility question overrides
  upsertEligibilityOverride: (override: EligibilityQuestionOverride) => void;
  removeEligibilityOverride: (questionId: string) => void;
  addEligibilityRule: (
    questionId: string,
    rule: Omit<EligibilityQuestionOverrideRule, 'outcomeId'> & {
      outcomeId?: string;
    }
  ) => void;
  updateEligibilityRule: (
    questionId: string,
    ruleIndex: number,
    patch: Partial<EligibilityQuestionOverrideRule>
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
      let nextL: QuizDraftPayload['L'];
      if (quizType === 'eligibility') {
        nextL = {
          quizType: 'eligibility',
          outcomes: (d.L?.quizType === 'eligibility' && d.L.outcomes) || [
            { id: 'eligible', name: 'Eligible' },
            { id: 'ineligible', name: 'Ineligible' },
          ],
          aiRouter: (d.L?.quizType === 'eligibility' && d.L.aiRouter) || {
            mode: 'default',
          },
          questionOverrides:
            (d.L?.quizType === 'eligibility' && d.L.questionOverrides) || [],
        };
      } else if (quizType === 'product-plan-matcher') {
        nextL = {
          quizType: 'product-plan-matcher',
          products:
            d.L?.quizType === 'product-plan-matcher' ? d.L.products : [],
          aiRouter:
            (d.L?.quizType === 'product-plan-matcher' && d.L.aiRouter) ||
            ({ mode: 'default' } as const),
        };
      } else if (quizType === 'assessment-benchmark') {
        const prev = d.L?.quizType === 'assessment-benchmark' ? d.L : undefined;
        const parsed = LogicDraftSchema.parse({
          quizType: 'assessment-benchmark',
          benchmarks: prev?.benchmarks,
          outputTemplate: prev?.outputTemplate,
          synthesisPrompt: prev?.synthesisPrompt,
        }) as Extract<
          QuizDraftPayload['L'],
          { quizType: 'assessment-benchmark' }
        >;
        nextL = parsed;
      } else {
        nextL = { ...baseL, quizType } as QuizDraftPayload['L'];
      }
      state.draft = { ...d, L: nextL };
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
                L: ((): Extract<
                  QuizDraftPayload['L'],
                  { quizType: 'assessment-benchmark' }
                > =>
                  LogicDraftSchema.parse({
                    quizType: 'assessment-benchmark',
                  }) as Extract<
                    QuizDraftPayload['L'],
                    { quizType: 'assessment-benchmark' }
                  >)(),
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
      const removed = new Set(
        Array.from(prevIds).filter(id => !nextIds.has(id))
      );

      // Clear option-level outcome references
      const nextQ = (d.Q ?? []).map(q => {
        if (q.type !== 'single' && q.type !== 'multi') return q;
        const options = (q.options ?? []).map(opt =>
          removed.has(opt.outcomeId ?? '')
            ? { ...opt, outcomeId: undefined }
            : opt
        );
        return { ...q, options };
      });

      // Clear rule-level outcome references and drop overrides that become empty
      const nextOverrides: EligibilityQuestionOverride[] = (
        currentL.questionOverrides ?? []
      )
        .map(o => ({
          ...o,
          rules: (o.rules ?? []).filter(r => !removed.has(r.outcomeId ?? '')),
        }))
        .filter(o => (o.rules ?? []).length > 0);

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
      const bms: AssessmentBenchmarkBenchmark[] = Array.isArray(L.benchmarks)
        ? (L.benchmarks as AssessmentBenchmarkBenchmark[])
        : [];
      if (bms.length >= 8) return; // enforce UI limit
      const id = `bm_${nanoid(8)}`;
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
          outputTemplate:
            L.outputTemplate as AssessmentBenchmarkLogic['outputTemplate'],
        },
      };
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  },
  updateBenchmark: benchmark => {
    set(state => {
      const draft = state.draft;
      if (!draft || draft.L?.quizType !== 'assessment-benchmark') return;
      type AssessmentBenchmarkLDraft = Extract<
        QuizDraftPayload['L'],
        { quizType: 'assessment-benchmark' }
      >;
      const logic = draft.L as AssessmentBenchmarkLDraft;
      const benchmarkList: AssessmentBenchmarkBenchmark[] = (logic.benchmarks ??
        []) as AssessmentBenchmarkBenchmark[];
      const updatedBenchmarks = benchmarkList.map(bm =>
        bm.id === benchmark.id ? { ...bm, ...benchmark } : bm
      );
      state.draft = {
        ...draft,
        L: { ...logic, benchmarks: updatedBenchmarks },
      };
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
      const list: EligibilityQuestionOverride[] =
        currentL.questionOverrides ?? [];
      const idx = list.findIndex(o => o.questionId === override.questionId);
      const normalizedRules: EligibilityQuestionOverrideRule[] = (
        override.rules ?? []
      )
        .filter(r => typeof r.outcomeId === 'string' && r.outcomeId.length > 0)
        .map(r => ({ ...r, shortCircuit: Boolean(r.shortCircuit) }));
      const merged: EligibilityQuestionOverride =
        idx >= 0
          ? {
              ...list[idx]!,
              ...override,
              rules:
                normalizedRules.length > 0 ? normalizedRules : list[idx]!.rules,
            }
          : { ...override, rules: normalizedRules };
      // Only include merged override if it has at least one rule. If updating and rules become empty, drop the entry.
      const next: EligibilityQuestionOverride[] = (() => {
        const hasRules = (merged.rules ?? []).length > 0;
        if (idx >= 0) {
          if (!hasRules) return list.filter((_, i) => i !== idx);
          return list.map((o, i) => (i === idx ? merged : o));
        }
        if (!hasRules) return list;
        return [...list, merged];
      })();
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
      const bms: AssessmentBenchmarkBenchmark[] = (L.benchmarks ??
        []) as AssessmentBenchmarkBenchmark[];
      const next = bms.filter(b => b.id !== id);
      state.draft = { ...d, L: { ...L, benchmarks: next } };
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
      const bms: AssessmentBenchmarkBenchmark[] = (L.benchmarks ??
        []) as AssessmentBenchmarkBenchmark[];
      const next = bms.map(b => {
        if (b.id !== benchmarkId) return b;
        const setIds = new Set<string>(b.associatedQuestions ?? []);
        if (setIds.has(questionId)) setIds.delete(questionId);
        else setIds.add(questionId);
        return { ...b, associatedQuestions: Array.from(setIds) };
      });
      state.draft = { ...d, L: { ...L, benchmarks: next } };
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
      const list: EligibilityQuestionOverride[] =
        currentL.questionOverrides ?? [];
      const idx = list.findIndex(o => o.questionId === questionId);
      const base: EligibilityQuestionOverride =
        idx >= 0 ? list[idx]! : { questionId, rules: [] };
      const outcomes = currentL.outcomes ?? [];
      const fallbackOutcomeId = outcomes[0]?.id ?? '';
      const normalizedRule: EligibilityQuestionOverrideRule = {
        op: rule.op,
        value: rule.value,
        outcomeId: rule.outcomeId ?? fallbackOutcomeId,
        shortCircuit: Boolean(rule.shortCircuit),
      };
      if (!normalizedRule.outcomeId) return; // cannot add without an outcome
      const rules: EligibilityQuestionOverrideRule[] = [
        ...(base.rules ?? []),
        normalizedRule,
      ];
      const updated: EligibilityQuestionOverride = {
        ...base,
        rules,
      };
      const next: EligibilityQuestionOverride[] =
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
      state.draft = {
        ...d,
        L: { ...L, synthesisPrompt: prompt },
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
      const list: EligibilityQuestionOverride[] =
        currentL.questionOverrides ?? [];
      const idx = list.findIndex(o => o.questionId === questionId);
      if (idx < 0) return;
      const base = list[idx]!;
      const rules: EligibilityQuestionOverrideRule[] = [
        ...((base.rules ?? []) as EligibilityQuestionOverrideRule[]),
      ];
      if (ruleIndex < 0 || ruleIndex >= rules.length) return;
      const prev = rules[ruleIndex]!;
      const updatedRule: EligibilityQuestionOverrideRule = {
        ...prev,
        ...patch,
      };
      const shouldRemove =
        (Object.prototype.hasOwnProperty.call(patch, 'outcomeId') &&
          (patch.outcomeId === undefined || patch.outcomeId === '')) ||
        updatedRule.outcomeId === '';
      if (shouldRemove) {
        rules.splice(ruleIndex, 1);
      } else {
        rules[ruleIndex] = updatedRule;
      }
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
      state.draft = {
        ...d,
        L: { ...L, outputTemplate: template },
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
      const rules: EligibilityQuestionOverrideRule[] = (
        base.rules ?? []
      ).filter((_, i) => i !== ruleIndex);
      const next =
        (rules?.length ?? 0) === 0
          ? list.filter((_, i) => i !== idx)
          : list.map((o, i) => (i === idx ? { ...base, rules } : o));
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
