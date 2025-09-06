import type { QuizDraftPayload, QuizType } from '@aery/types';
import { MAX_BENCHMARKS } from '@/hooks/quiz-draft-logic.constants';
import { LogicDraftSchema } from '@aery/types';

/**
 * Logic factory: returns a default logic configuration for a given quiz type.
 * - Preserves compatible fields from `prev` during type switches to reduce
 *   accidental data loss while editing.
 * - Validates assessment structures with `LogicDraftSchema` to ensure the
 *   returned slice always conforms to the Zod schema.
 */
export function buildLogicForType(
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
      const sanitizedBenchmarks = Array.isArray(prevBenchmarks)
        ? prevBenchmarks.slice(0, MAX_BENCHMARKS)
        : undefined;
      const candidate = {
        quizType: 'assessment-benchmark',
        benchmarks: sanitizedBenchmarks,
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
      return ((): Extract<
        QuizDraftPayload['L'],
        { quizType: 'diagnostic' }
      > => {
        const candidate = {
          quizType: 'diagnostic' as const,
          themes:
            prev?.quizType === 'diagnostic'
              ? Array.from(
                  new Map((prev.themes ?? []).map(t => [t.id, t])).values()
                )
              : [],
          instruction:
            prev?.quizType === 'diagnostic' ? prev.instruction : undefined,
        };
        const res = LogicDraftSchema.safeParse(candidate as unknown);
        return res.success
          ? (res.data as Extract<
              QuizDraftPayload['L'],
              { quizType: 'diagnostic' }
            >)
          : ({
              quizType: 'diagnostic',
              themes: [],
              instruction: undefined,
            } as const);
      })();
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
