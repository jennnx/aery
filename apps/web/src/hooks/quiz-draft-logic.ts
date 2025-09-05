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
import { mutateDraft } from '@/hooks/quiz-draft-shared';
import type { SliceSet, SliceStoreBase } from '@/hooks/quiz-draft-shared';

const MAX_BENCHMARKS = 8 as const;

/**
 * Build a default logic configuration for the provided quiz type.
 * When `prev` is supplied and matches the requested type, some fields
 * are preserved to avoid blowing away user input during type switches.
 */
function buildLogicForType(
  quizType: QuizType,
  prev?: QuizDraftPayload['L']
): QuizDraftPayload['L'] {
  switch (quizType) {
    case 'eligibility':
      return {
        quizType: 'eligibility',
        outcomes: (prev?.quizType === 'eligibility' && prev.outcomes) || [
          { id: 'eligible', name: 'Eligible' },
          { id: 'ineligible', name: 'Ineligible' },
        ],
        aiRouter:
          (prev?.quizType === 'eligibility' && prev.aiRouter) ||
          ({ mode: 'default' } as const),
        questionOverrides:
          (prev?.quizType === 'eligibility' && prev.questionOverrides) || [],
      } as const;
    case 'product-plan-matcher':
      return {
        quizType: 'product-plan-matcher',
        products:
          prev?.quizType === 'product-plan-matcher' ? prev.products : [],
        aiRouter:
          (prev?.quizType === 'product-plan-matcher' && prev.aiRouter) ||
          ({ mode: 'default' } as const),
      } as const;
    case 'assessment-benchmark': {
      const prevBenchmarks =
        prev?.quizType === 'assessment-benchmark' ? prev.benchmarks : undefined;
      const candidate = {
        quizType: 'assessment-benchmark',
        benchmarks: prevBenchmarks,
        outputTemplate:
          prev?.quizType === 'assessment-benchmark'
            ? prev.outputTemplate
            : undefined,
        synthesisPrompt:
          prev?.quizType === 'assessment-benchmark'
            ? prev.synthesisPrompt
            : undefined,
      } as const;
      const result = LogicDraftSchema.safeParse(candidate);
      return (
        result.success
          ? result.data
          : {
              quizType: 'assessment-benchmark',
              benchmarks: [],
              synthesisPrompt: undefined,
              outputTemplate: 'scorecard-table',
            }
      ) as Extract<QuizDraftPayload['L'], { quizType: 'assessment-benchmark' }>;
    }
    case 'diagnostic':
      return {
        quizType: 'diagnostic',
      } as Extract<QuizDraftPayload['L'], { quizType: 'diagnostic' }>;
    case 'personality-quiz':
      return {
        quizType: 'personality-quiz',
      } as Extract<QuizDraftPayload['L'], { quizType: 'personality-quiz' }>;
    case 'calculator-estimator':
      return {
        quizType: 'calculator-estimator',
      } as Extract<QuizDraftPayload['L'], { quizType: 'calculator-estimator' }>;
    default: {
      const _exhaustive: never = quizType;
      return _exhaustive;
    }
  }
}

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

/**
 * Factory that builds the Logic slice using the provided set.
 */
export const createLogicSlice = <TState extends SliceStoreBase>(
  set: SliceSet<TState>
): LogicSliceActions => ({
  setQuizType: quizType => {
    mutateDraft(set, (state, d) => {
      const current = d.L?.quizType;
      if (current === quizType) return;
      // Rebuild logic slice for the new type while preserving compatible fields.
      const nextL = buildLogicForType(quizType, d.L ?? undefined);
      state.draft = { ...d, L: nextL };
    });
  },
  resetLogicForQuizType: quizType => {
    mutateDraft(set, (state, d) => {
      // Discard existing logic and replace with fresh defaults.
      const nextDraft: QuizDraftPayload = {
        ...d,
        L: buildLogicForType(quizType),
      };
      state.draft = nextDraft;
    });
  },
  setPlanMatcherProducts: products => {
    mutateDraft(set, (state, d) => {
      const currentL = d.L;
      if (currentL?.quizType !== 'product-plan-matcher') return;
      state.draft = { ...d, L: { ...currentL, products } };
    });
  },
  setPlanMatcherAIRouter: router => {
    mutateDraft(set, (state, d) => {
      const currentL = d.L;
      if (currentL?.quizType !== 'product-plan-matcher') return;
      state.draft = { ...d, L: { ...currentL, aiRouter: router } };
    });
  },
  setEligibilityOutcomes: outcomes => {
    mutateDraft(set, (state, d) => {
      const currentL = d.L;
      if (currentL?.quizType !== 'eligibility') return;
      const prevIds = new Set((currentL.outcomes ?? []).map(o => o.id));
      const nextIds = new Set(outcomes.map(o => o.id));
      const removed = new Set(
        Array.from(prevIds).filter(id => !nextIds.has(id))
      );

      const nextQ = (d.Q ?? []).map(q => {
        if (q.type !== 'single' && q.type !== 'multi') return q;
        const options = (q.options ?? []).map(opt =>
          removed.has(opt.outcomeId ?? '')
            ? { ...opt, outcomeId: undefined }
            : opt
        );
        return { ...q, options };
      });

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
    });
  },
  setEligibilityAIRouter: router => {
    mutateDraft(set, (state, d) => {
      const currentL = d.L;
      if (currentL?.quizType !== 'eligibility') return;
      state.draft = { ...d, L: { ...currentL, aiRouter: router } };
    });
  },
  // ===== Assessment / Benchmark actions =====
  addBenchmark: () => {
    mutateDraft(set, (state, d) => {
      if ((d.L?.quizType ?? '') !== 'assessment-benchmark') return;
      type AssessmentBenchmarkLDraft = Extract<
        QuizDraftPayload['L'],
        { quizType: 'assessment-benchmark' }
      >;
      const L = d.L as AssessmentBenchmarkLDraft;
      const bms: AssessmentBenchmarkBenchmark[] = Array.isArray(L.benchmarks)
        ? (L.benchmarks as AssessmentBenchmarkBenchmark[])
        : [];
      if (bms.length >= MAX_BENCHMARKS) return;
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
    });
  },
  updateBenchmark: benchmark => {
    mutateDraft(set, (state, draft) => {
      if (draft.L?.quizType !== 'assessment-benchmark') return;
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
    });
  },
  upsertEligibilityOverride: override => {
    mutateDraft(set, (state, d) => {
      const currentL = d.L;
      if (currentL?.quizType !== 'eligibility') return;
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
      const next: EligibilityQuestionOverride[] = (() => {
        const hasRules = (merged.rules ?? []).length > 0;
        if (idx >= 0)
          return hasRules
            ? list.map((o, i) => (i === idx ? merged : o))
            : list.filter((_, i) => i !== idx);
        return hasRules ? [...list, merged] : list;
      })();
      state.draft = { ...d, L: { ...currentL, questionOverrides: next } };
    });
  },
  removeBenchmark: id => {
    mutateDraft(set, (state, d) => {
      if (d.L?.quizType !== 'assessment-benchmark') return;
      type AssessmentBenchmarkLDraft = Extract<
        QuizDraftPayload['L'],
        { quizType: 'assessment-benchmark' }
      >;
      const L = d.L as AssessmentBenchmarkLDraft;
      const bms: AssessmentBenchmarkBenchmark[] = (L.benchmarks ??
        []) as AssessmentBenchmarkBenchmark[];
      const next = bms.filter(b => b.id !== id);
      state.draft = { ...d, L: { ...L, benchmarks: next } };
    });
  },
  removeEligibilityOverride: questionId => {
    mutateDraft(set, (state, d) => {
      const currentL = d.L;
      if (currentL?.quizType !== 'eligibility') return;
      const list = currentL.questionOverrides ?? [];
      const next = list.filter(o => o.questionId !== questionId);
      state.draft = { ...d, L: { ...currentL, questionOverrides: next } };
    });
  },
  assignQuestionToBenchmark: (benchmarkId, questionId) => {
    mutateDraft(set, (state, d) => {
      if (d.L?.quizType !== 'assessment-benchmark') return;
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
    });
  },
  addEligibilityRule: (questionId, rule) => {
    mutateDraft(set, (state, d) => {
      const currentL = d.L;
      if (currentL?.quizType !== 'eligibility') return;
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
      if (!normalizedRule.outcomeId) return;
      const rules: EligibilityQuestionOverrideRule[] = [
        ...(base.rules ?? []),
        normalizedRule,
      ];
      const updated: EligibilityQuestionOverride = { ...base, rules };
      const next: EligibilityQuestionOverride[] =
        idx >= 0
          ? list.map((o, i) => (i === idx ? updated : o))
          : [...list, updated];
      state.draft = { ...d, L: { ...currentL, questionOverrides: next } };
    });
  },
  setSynthesisPrompt: prompt => {
    mutateDraft(set, (state, d) => {
      if (d.L?.quizType !== 'assessment-benchmark') return;
      type AssessmentBenchmarkLDraft = Extract<
        QuizDraftPayload['L'],
        { quizType: 'assessment-benchmark' }
      >;
      const L = d.L as AssessmentBenchmarkLDraft;
      state.draft = { ...d, L: { ...L, synthesisPrompt: prompt } };
    });
  },
  updateEligibilityRule: (questionId, ruleIndex, patch) => {
    mutateDraft(set, (state, d) => {
      const currentL = d.L;
      if (currentL?.quizType !== 'eligibility') return;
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
      if (shouldRemove) rules.splice(ruleIndex, 1);
      else rules[ruleIndex] = updatedRule;
      const updated: EligibilityQuestionOverride = { ...base, rules };
      const next = list.map((o, i) => (i === idx ? updated : o));
      state.draft = { ...d, L: { ...currentL, questionOverrides: next } };
    });
  },
  setOutputTemplate: template => {
    mutateDraft(set, (state, d) => {
      if (d.L?.quizType !== 'assessment-benchmark') return;
      type AssessmentBenchmarkLDraft = Extract<
        QuizDraftPayload['L'],
        { quizType: 'assessment-benchmark' }
      >;
      const L = d.L as AssessmentBenchmarkLDraft;
      state.draft = { ...d, L: { ...L, outputTemplate: template } };
    });
  },
  removeEligibilityRule: (questionId, ruleIndex) => {
    mutateDraft(set, (state, d) => {
      const currentL = d.L;
      if (currentL?.quizType !== 'eligibility') return;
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
      state.draft = { ...d, L: { ...currentL, questionOverrides: next } };
    });
  },
});
