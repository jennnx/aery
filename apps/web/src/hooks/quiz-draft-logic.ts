// Logic slice for quiz drafts: public action creator delegates to domain
// submodules for readability and cohesion. Keep this file as the single
// export point to preserve the external API while making internals modular.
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
  DiagnosticTheme,
} from '@aery/types';
import { mutateDraft } from '@/hooks/quiz-draft-shared';
import type { SliceSet, SliceStoreBase } from '@/hooks/quiz-draft-shared';
import { buildLogicForType } from '@/hooks/quiz-draft-logic.factory';
import { MAX_BENCHMARKS } from '@/hooks/quiz-draft-logic.constants';

// Upper bound to prevent unbounded UI lists and unwieldy scoring logic.
// Sourced from shared constants to avoid duplication.

export type LogicSliceActions = {
  setQuizType: (quizType: QuizType) => void;
  resetLogicForQuizType: (quizType: QuizType) => void;
  setPlanMatcherProducts: (products: PlanMatcherProduct[]) => void;
  setPlanMatcherAIRouter: (router: PlanMatcherAIRouter) => void;
  // Diagnostic
  setDiagnosticThemes: (themes: DiagnosticTheme[]) => void;
  setDiagnosticInstruction: (instruction?: string) => void;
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
  // Cascade cleanup
  cleanupReferencesToQuestion: (questionId: string) => void;
};

/**
 * Factory that builds the Logic slice using the provided set.
 */
// Public action creator: delegates to domain-specific helpers for clarity.
export const createLogicSlice = <TState extends SliceStoreBase>(
  set: SliceSet<TState>
): LogicSliceActions => ({
  ...createGeneralLogicActions(set),
  ...createPlanMatcherActions(set),
  ...createDiagnosticActions(set),
  ...createEligibilityActions(set),
  ...createAssessmentBenchmarkActions(set),
  ...createCleanupActions(set),
});

// ---- General logic actions (type switching/reset) ----
function createGeneralLogicActions<TState extends SliceStoreBase>(
  set: SliceSet<TState>
) {
  return {
    setQuizType: (quizType: QuizType) => {
      mutateDraft(set, (state, d) => {
        const current = d.L?.quizType;
        if (current === quizType) return;
        const nextL = buildLogicForType(quizType, d.L ?? undefined);
        state.draft = { ...d, L: nextL };
      });
    },
    resetLogicForQuizType: (quizType: QuizType) => {
      mutateDraft(set, (state, d) => {
        state.draft = {
          ...d,
          L: buildLogicForType(quizType),
        };
      });
    },
  } satisfies Pick<LogicSliceActions, 'setQuizType' | 'resetLogicForQuizType'>;
}

// ---- Diagnostic actions ----
function createDiagnosticActions<TState extends SliceStoreBase>(
  set: SliceSet<TState>
) {
  return {
    setDiagnosticThemes: (themes: DiagnosticTheme[]) => {
      mutateDraft(set, (state, d) => {
        const L = d.L;
        if (L?.quizType !== 'diagnostic') return;
        const unique = Array.from(new Map(themes.map(t => [t.id, t])).values());
        const nextThemes = unique.slice(0, 7);
        state.draft = { ...d, L: { ...L, themes: nextThemes } };
      });
    },
    setDiagnosticInstruction: (instruction?: string) => {
      mutateDraft(set, (state, d) => {
        const L = d.L;
        if (L?.quizType !== 'diagnostic') return;
        const nextInstruction =
          (instruction ?? '').slice(0, 4000).trim() || undefined;
        state.draft = { ...d, L: { ...L, instruction: nextInstruction } };
      });
    },
  } satisfies Pick<
    LogicSliceActions,
    'setDiagnosticThemes' | 'setDiagnosticInstruction'
  >;
}

// ---- Plan matcher actions ----
function createPlanMatcherActions<TState extends SliceStoreBase>(
  set: SliceSet<TState>
) {
  return {
    setPlanMatcherProducts: (products: PlanMatcherProduct[]) => {
      mutateDraft(set, (state, d) => {
        const currentL = d.L;
        if (currentL?.quizType !== 'product-plan-matcher') return;
        state.draft = { ...d, L: { ...currentL, products } };
      });
    },
    setPlanMatcherAIRouter: (router: PlanMatcherAIRouter) => {
      mutateDraft(set, (state, d) => {
        const currentL = d.L;
        if (currentL?.quizType !== 'product-plan-matcher') return;
        state.draft = { ...d, L: { ...currentL, aiRouter: router } };
      });
    },
  } satisfies Pick<
    LogicSliceActions,
    'setPlanMatcherProducts' | 'setPlanMatcherAIRouter'
  >;
}

// ---- Eligibility actions ----
function createEligibilityActions<TState extends SliceStoreBase>(
  set: SliceSet<TState>
) {
  return {
    setEligibilityOutcomes: (outcomes: EligibilityOutcome[]) => {
      mutateDraft(set, (state, d) => {
        const currentL = d.L;
        if (currentL?.quizType !== 'eligibility') return;
        const prevIds = new Set((currentL.outcomes ?? []).map(o => o.id));
        const nextIds = new Set(outcomes.map(o => o.id));
        const removed = new Set(
          Array.from(prevIds).filter(id => !nextIds.has(id))
        );
        if (removed.size === 0) {
          state.draft = { ...d, L: { ...currentL, outcomes } };
          return;
        }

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
    setEligibilityAIRouter: (router: EligibilityAIRouter) => {
      mutateDraft(set, (state, d) => {
        const currentL = d.L;
        if (currentL?.quizType !== 'eligibility') return;
        state.draft = { ...d, L: { ...currentL, aiRouter: router } };
      });
    },
    upsertEligibilityOverride: (override: EligibilityQuestionOverride) => {
      mutateDraft(set, (state, d) => {
        const currentL = d.L;
        if (currentL?.quizType !== 'eligibility') return;
        const list: EligibilityQuestionOverride[] =
          currentL.questionOverrides ?? [];
        const idx = list.findIndex(o => o.questionId === override.questionId);
        const normalizedRules: EligibilityQuestionOverrideRule[] = (
          override.rules ?? []
        )
          .filter(
            r => typeof r.outcomeId === 'string' && r.outcomeId.length > 0
          )
          .map(r => ({ ...r, shortCircuit: Boolean(r.shortCircuit) }));
        const merged: EligibilityQuestionOverride =
          idx >= 0
            ? {
                ...list[idx]!,
                ...override,
                rules:
                  normalizedRules.length > 0
                    ? normalizedRules
                    : list[idx]!.rules,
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
    removeEligibilityOverride: (questionId: string) => {
      mutateDraft(set, (state, d) => {
        const currentL = d.L;
        if (currentL?.quizType !== 'eligibility') return;
        const list = currentL.questionOverrides ?? [];
        const next = list.filter(o => o.questionId !== questionId);
        state.draft = { ...d, L: { ...currentL, questionOverrides: next } };
      });
    },
    addEligibilityRule: (
      questionId: string,
      rule: Omit<EligibilityQuestionOverrideRule, 'outcomeId'> & {
        outcomeId?: string;
      }
    ) => {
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
    updateEligibilityRule: (
      questionId: string,
      ruleIndex: number,
      patch: Partial<EligibilityQuestionOverrideRule>
    ) => {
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
    removeEligibilityRule: (questionId: string, ruleIndex: number) => {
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
  } satisfies Pick<
    LogicSliceActions,
    | 'setEligibilityOutcomes'
    | 'setEligibilityAIRouter'
    | 'upsertEligibilityOverride'
    | 'removeEligibilityOverride'
    | 'addEligibilityRule'
    | 'updateEligibilityRule'
    | 'removeEligibilityRule'
  >;
}

// ---- Assessment/Benchmark actions ----
function createAssessmentBenchmarkActions<TState extends SliceStoreBase>(
  set: SliceSet<TState>
) {
  return {
    addBenchmark: () => {
      mutateDraft(set, (state, d) => {
        if ((d.L?.quizType ?? '') !== 'assessment-benchmark') return;
        type AssessmentBenchmarkLDraft = Extract<
          QuizDraftPayload['L'],
          { quizType: 'assessment-benchmark' }
        >;
        const L = d.L as AssessmentBenchmarkLDraft;
        const bms = Array.isArray(L.benchmarks) ? L.benchmarks : [];
        if (bms.length >= MAX_BENCHMARKS) return;
        const id = `bm_${nanoid(8)}`;
        const next: AssessmentBenchmarkBenchmark = {
          id,
          name: '',
          description: '',
          associatedQuestions: [],
          scoringRange: { min: 0, max: 10 },
          rubric: { mode: 'default' } as const,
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
    updateBenchmark: (benchmark: AssessmentBenchmarkBenchmark) => {
      mutateDraft(set, (state, draft) => {
        if (draft.L?.quizType !== 'assessment-benchmark') return;
        type AssessmentBenchmarkLDraft = Extract<
          QuizDraftPayload['L'],
          { quizType: 'assessment-benchmark' }
        >;
        const logic = draft.L as AssessmentBenchmarkLDraft;
        const benchmarkList = logic.benchmarks ?? [];
        const updatedBenchmarks = benchmarkList.map(bm => {
          if (bm.id !== benchmark.id) return bm;
          // Preserve existing id even if incoming payload contains an id
          return { ...bm, ...benchmark, id: bm.id };
        });
        state.draft = {
          ...draft,
          L: { ...logic, benchmarks: updatedBenchmarks },
        };
      });
    },
    assignQuestionToBenchmark: (benchmarkId: string, questionId: string) => {
      mutateDraft(set, (state, d) => {
        if (d.L?.quizType !== 'assessment-benchmark') return;
        const exists = (d.Q ?? []).some(q => q.id === questionId);
        if (!exists) return;
        type AssessmentBenchmarkLDraft = Extract<
          QuizDraftPayload['L'],
          { quizType: 'assessment-benchmark' }
        >;
        const L = d.L as AssessmentBenchmarkLDraft;
        const bms = L.benchmarks ?? [];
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
    removeBenchmark: (id: string) => {
      mutateDraft(set, (state, d) => {
        if (d.L?.quizType !== 'assessment-benchmark') return;
        type AssessmentBenchmarkLDraft = Extract<
          QuizDraftPayload['L'],
          { quizType: 'assessment-benchmark' }
        >;
        const L = d.L as AssessmentBenchmarkLDraft;
        const bms = L.benchmarks ?? [];
        const next = bms.filter(b => b.id !== id);
        state.draft = { ...d, L: { ...L, benchmarks: next } };
      });
    },
    setSynthesisPrompt: (prompt: string) => {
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
    setOutputTemplate: (
      template: AssessmentBenchmarkLogic['outputTemplate']
    ) => {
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
  } satisfies Pick<
    LogicSliceActions,
    | 'addBenchmark'
    | 'updateBenchmark'
    | 'assignQuestionToBenchmark'
    | 'removeBenchmark'
    | 'setSynthesisPrompt'
    | 'setOutputTemplate'
  >;
}

// ---- Cleanup actions ----
function createCleanupActions<TState extends SliceStoreBase>(
  set: SliceSet<TState>
) {
  return {
    cleanupReferencesToQuestion: (questionId: string) => {
      mutateDraft(set, (state, d) => {
        // Clean up question option references (outcomeId, shortCircuit)
        // This handles cases where options in other questions might reference outcomes
        // that were tied to the deleted question
        if (d.Q) {
          d.Q = d.Q.map(q => {
            if (q.type !== 'single' && q.type !== 'multi') return q;
            const options = (q.options ?? []).map(opt => {
              // Note: We don't directly remove outcomeId references here since
              // outcomeId typically points to logic outcomes, not question IDs.
              // However, we could add logic here if needed for specific use cases.
              return opt;
            });
            return { ...q, options };
          });
        }

        // Clean up eligibility question overrides
        if (d.L?.quizType === 'eligibility') {
          const currentL = d.L;
          const questionOverrides = (currentL.questionOverrides ?? []).filter(
            override => override.questionId !== questionId
          );
          state.draft = {
            ...d,
            L: { ...currentL, questionOverrides },
          };
        }

        // Clean up assessment benchmark question associations
        if (d.L?.quizType === 'assessment-benchmark') {
          type AssessmentBenchmarkLDraft = Extract<
            QuizDraftPayload['L'],
            { quizType: 'assessment-benchmark' }
          >;
          const L = d.L as AssessmentBenchmarkLDraft;
          const benchmarks = (L.benchmarks ?? []).map(benchmark => ({
            ...benchmark,
            associatedQuestions: (benchmark.associatedQuestions ?? []).filter(
              id => id !== questionId
            ),
          }));
          state.draft = { ...d, L: { ...L, benchmarks } };
        }
      });
    },
  } satisfies Pick<LogicSliceActions, 'cleanupReferencesToQuestion'>;
}
