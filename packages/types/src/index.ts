/**
 * Aery Quiz Types (v0)
 *
 * For concepts and full data model, please see:
 * - docs/quiz-data-model.md
 * - docs/glossary.md
 * - docs/prd.md
 *
 * Quick glossary:
 * - Q (Questions): ordered list of question objects the respondent answers
 * - L (Logic): rules and prompts that turn answers into a result
 * - C (Config): presentation settings (brand color, welcome, lead collection, etc.)
 */
import { z } from 'zod';
import { refineQuestions } from './validators/release/refine-questions';
import { refineEligibility } from './validators/release/refine-eligibility';
import { refineAssessment } from './validators/release/refine-assessment';
import { CustomFieldSchema } from './shared';
import { zid } from 'convex-helpers/server/zod';

// Shared validators
export const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
export const hex = (label: string) =>
  z.string().regex(HEX_COLOR_REGEX, `${label} must be a hex color`);

// Enums / literals
// Quiz types (high-level categories) replacing legacy result-type taxonomy
export const QuizTypeSchema = z.enum([
  'assessment-benchmark',
  'diagnostic',
  'product-plan-matcher',
  'eligibility',
  'personality-quiz',
  'calculator-estimator',
]);

export type QuizType = z.infer<typeof QuizTypeSchema>;

export const QUIZ_TYPE_LABELS = {
  'assessment-benchmark': 'Assessment / Benchmark',
  diagnostic: 'Diagnostic (Problem Finder)',
  'product-plan-matcher': 'Product/Plan Matcher',
  eligibility: 'Eligibility',
  'personality-quiz': 'Personality Quiz',
  'calculator-estimator': 'Calculator / Estimator',
} as const satisfies Record<QuizType, string>;

// Short labels for compact UIs
export const QUIZ_TYPE_SHORT_LABELS = {
  'assessment-benchmark': 'Assessment',
  diagnostic: 'Diagnostic',
  'product-plan-matcher': 'Matcher',
  eligibility: 'Eligibility',
  'personality-quiz': 'Personality',
  'calculator-estimator': 'Calculator',
} as const satisfies Record<QuizType, string>;

// Quiz types that are on the roadmap but not yet supported for publishing
export const UNSUPPORTED_QUIZ_TYPES: ReadonlyArray<QuizType> = [
  'personality-quiz',
  'calculator-estimator',
] as const;

// Legacy ResultsMode removed as part of AER-74 migration.

export const ScoringModeSchema = z.enum(['majority', 'points']);
export type ScoringMode = z.infer<typeof ScoringModeSchema>;

const allowedPromptTokensBase = [
  'answers',
  'businessProfile',
  'goal',
  'products',
  'eligibilityRules',
  'result',
] as const;

const createUserTemplateSchema = (allowed: ReadonlyArray<string>) =>
  z
    .string()
    .max(4000)
    .refine((s: string) => {
      const matches = [...s.matchAll(/\{([^}]+)\}/g)].map(m => m[1] ?? '');
      return matches.every(m => (allowed as ReadonlyArray<string>).includes(m));
    }, 'Unsupported placeholder detected in userTemplate');

export const UserTemplateSchema = createUserTemplateSchema(
  allowedPromptTokensBase
);

export const RESULT_PROMPT_MAX_LENGTH = 4000;

export const ResultLengthSchema = z.enum(['short', 'medium', 'long']);
export type ResultLength = z.infer<typeof ResultLengthSchema>;

export const ResultToneSchema = z.enum([
  'professional',
  'friendly',
  'bold',
  'playful',
]);
export type ResultTone = z.infer<typeof ResultToneSchema>;

export const DEFAULT_RESULTS_KNOBS = {
  length: 'medium',
  tone: 'professional',
} as const satisfies {
  length: ResultLength;
  tone: ResultTone;
};

export const ResultsKnobsSchema = z.object({
  length: ResultLengthSchema.default(DEFAULT_RESULTS_KNOBS.length),
  tone: ResultToneSchema.default(DEFAULT_RESULTS_KNOBS.tone),
});
export type ResultsKnobs = z.infer<typeof ResultsKnobsSchema>;

export const DEFAULT_RESULTS_PROMPT = [
  '<result_request>',
  "Summarize the respondent's answers and deliver a personalized takeaway.",
  '</result_request>',
  '',
  '<output_length>Provide a balanced response: two concise paragraphs plus three action items.</output_length>',
  '',
  "<tone>Professional yet encouraging. Avoid hype; stay grounded in the respondent's context.</tone>",
  '',
  '<structure>',
  '  <summary>Capture the primary insight revealed by their answers.</summary>',
  '  <insights>Highlight up to three supporting insights with short labels.</insights>',
  '  <next_steps>Offer concrete next steps or resources, formatted as bullet points.</next_steps>',
  '</structure>',
].join('\n');

export const ResultsDraftSchema = z.object({
  prompt: z
    .string()
    .max(RESULT_PROMPT_MAX_LENGTH)
    .optional()
    .refine(value => (value ? /\S/.test(value) : true), {
      message:
        'results.prompt must contain at least one non-whitespace character when provided',
    }),
  knobs: ResultsKnobsSchema.default({ ...DEFAULT_RESULTS_KNOBS }),
});
export type ResultsDraft = z.infer<typeof ResultsDraftSchema>;

export const ResultsSchema = z.object({
  prompt: z
    .string()
    .min(1, { message: 'results.prompt is required' })
    .max(RESULT_PROMPT_MAX_LENGTH)
    .refine(value => /\S/.test(value), {
      message:
        'results.prompt must contain at least one non-whitespace character',
    }),
  knobs: ResultsKnobsSchema,
});
export type ResultsConfig = z.infer<typeof ResultsSchema>;

export const createDefaultResultsDraft = (): ResultsDraft => ({
  prompt: DEFAULT_RESULTS_PROMPT,
  knobs: { ...DEFAULT_RESULTS_KNOBS },
});

// Questions
const QuestionBaseSchema = z.object({
  id: z.string(),
  type: z.enum(['single', 'multi', 'likert', 'text', 'number']),
  prompt: z.string(),
  hintText: z.string().optional(),
  required: z.boolean(),
});

const SingleQuestionSchema = QuestionBaseSchema.extend({
  type: z.literal('single'),
  // Accept an empty validation object for drafts
  validation: z.object({}).optional(),
  allowCustomInput: z.boolean().default(false),
  options: z
    .array(
      z.object({
        id: z.string(),
        label: z
          .string()
          .min(1)
          .refine(s => /\S/.test(s), {
            message: 'label must contain at least one non-whitespace character',
          }),
        outcomeId: z.string().optional(),
        shortCircuit: z.boolean().optional(),
        points: z.record(z.number()).optional(),
      })
    )
    .min(1),
});

const MultiQuestionSchema = QuestionBaseSchema.extend({
  type: z.literal('multi'),
  // Allow empty or partial validation; defaults applied at runtime
  validation: z
    .object({
      minSelections: z.number().min(0).optional(),
      maxSelections: z.number().min(0).optional(),
    })
    .default({}),
  allowCustomInput: z.boolean().default(false),
  options: z
    .array(
      z.object({
        id: z.string(),
        label: z
          .string()
          .min(1)
          .refine(s => /\S/.test(s), {
            message: 'label must contain at least one non-whitespace character',
          }),
        outcomeId: z.string().optional(),
        shortCircuit: z.boolean().optional(),
        points: z.record(z.number()).optional(),
      })
    )
    .min(1),
}).superRefine((q, ctx) => {
  const optsLen = Array.isArray(q.options) ? q.options.length : 0;
  const min = q.validation?.minSelections;
  const max = q.validation?.maxSelections;
  if (min !== undefined && min > optsLen) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['validation', 'minSelections'],
      message: 'minSelections must be <= number of options',
    });
  }
  if (max !== undefined && max > optsLen) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['validation', 'maxSelections'],
      message: 'maxSelections must be <= number of options',
    });
  }
  if (min !== undefined && max !== undefined && max < min) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['validation', 'maxSelections'],
      message: 'maxSelections must be >= minSelections',
    });
  }
});

const LikertQuestionSchema = QuestionBaseSchema.extend({
  type: z.literal('likert'),
  // Allow empty/partial; defaults applied at runtime (min=1, max=5)
  validation: z
    .object({
      min: z.number().int().optional(),
      max: z.number().int().optional(),
    })
    .superRefine((v, ctx) => {
      if (v.min !== undefined) {
        if (!(v.min >= 1)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['min'],
            message: 'Likert min must be >= 1',
          });
        }
      }
      if (v.max !== undefined) {
        if (!(v.max >= 1)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['max'],
            message: 'Likert max must be >= 1',
          });
        }
      }
      if (v.min !== undefined && v.max !== undefined && v.max < v.min) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['max'],
          message: 'Likert max must be >= min',
        });
      }
      if (v.min !== undefined && v.max !== undefined && v.max - v.min > 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['max'],
          message: 'Likert range must be ≤ 11 points',
        });
      }
    })
    .default({}),
  allowCustomInput: z.boolean().default(false),
  leftLabel: z
    .string()
    .max(64)
    .refine(s => /\S/.test(s), {
      message: 'leftLabel must contain at least one non-whitespace character',
    })
    .optional(),
  rightLabel: z
    .string()
    .max(64)
    .refine(s => /\S/.test(s), {
      message: 'rightLabel must contain at least one non-whitespace character',
    })
    .optional(),
});

// Text question
const TextQuestionSchema = QuestionBaseSchema.extend({
  type: z.literal('text'),
  allowCustomInput: z.literal(true).default(true),
  validation: z
    .object({
      minLength: z.number().int().min(0).optional(),
      maxLength: z.number().int().min(0).optional(),
      pattern: z.string().optional(),
    })
    .default({})
    .superRefine((v, ctx) => {
      if (
        v.minLength !== undefined &&
        v.maxLength !== undefined &&
        v.maxLength < v.minLength
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['maxLength'],
          message: 'validation.maxLength must be >= validation.minLength',
        });
      }
      if (v.pattern !== undefined) {
        try {
          void new RegExp(v.pattern);
        } catch {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['pattern'],
            message: 'validation.pattern must be a valid regular expression',
          });
        }
      }
    }),
  placeholder: z.string().optional(),
});

// Number question
const NumberQuestionSchema = QuestionBaseSchema.extend({
  type: z.literal('number'),
  allowCustomInput: z.literal(true).default(true),
  validation: z
    .object({
      minValue: z.number().optional(),
      maxValue: z.number().optional(),
      integer: z.boolean().optional(),
    })
    .default({})
    .superRefine((v, ctx) => {
      if (
        v.minValue !== undefined &&
        v.maxValue !== undefined &&
        v.maxValue < v.minValue
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['maxValue'],
          message: 'validation.maxValue must be >= validation.minValue',
        });
      }
    }),
  placeholder: z.string().optional(),
});

export const QuestionSchema = z.union([
  SingleQuestionSchema,
  MultiQuestionSchema,
  LikertQuestionSchema,
  TextQuestionSchema,
  NumberQuestionSchema,
]);
export type Question = z.infer<typeof QuestionSchema>;

// Logic layer (L)
export const EligibilityRuleOpSchema = z.enum([
  '=',
  '!=',
  '>',
  '>=',
  '<',
  '<=',
  'in',
  'contains',
]);

export const EligibilityRuleSchema = z.object({
  questionId: z.string(),
  op: EligibilityRuleOpSchema,
  value: z.union([z.string(), z.number(), z.array(z.string())]),
});
export type EligibilityRule = z.infer<typeof EligibilityRuleSchema>;

export const AICheckSchema = z.object({
  questionId: z.string(),
  prompt: z.string().max(4000),
  model: z.string(),
});

export const EligibilitySchema = z.object({
  logic: z.enum(['AND', 'OR']),
  rules: z.array(EligibilityRuleSchema).default([]),
  aiChecks: z.array(AICheckSchema).default([]),
});

export const ScoringSchema = z.object({ mode: ScoringModeSchema });

export const PlanMatcherProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z
    .string()
    .min(1)
    .refine(s => /\S/.test(s), {
      message: 'description must contain at least one non-whitespace character',
    }),
  url: z.string().url().optional(),
  imageUrl: z.string().url().optional(),
});
export type PlanMatcherProduct = z.infer<typeof PlanMatcherProductSchema>;

export const PlanMatcherAIRouterSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('default') }),
  z.object({
    mode: z.literal('custom'),
    prompt: z
      .string()
      .min(1)
      .max(4000)
      .refine(s => /\S/.test(s), {
        message: 'prompt must contain at least one non-whitespace character',
      }),
  }),
]);
export type PlanMatcherAIRouter = z.infer<typeof PlanMatcherAIRouterSchema>;

export const PlanMatcherLogicSchema = z.object({
  quizType: z.literal('product-plan-matcher'),
  products: z
    .array(PlanMatcherProductSchema)
    .min(1)
    .superRefine((prods, ctx) => {
      const ids = new Set<string>();
      prods.forEach((p, idx) => {
        if (ids.has(p.id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `duplicate product id "${p.id}"`,
            path: [idx, 'id'],
          });
        }
        ids.add(p.id);
      });
    }),
  aiRouter: PlanMatcherAIRouterSchema,
});
export type PlanMatcherLogic = z.infer<typeof PlanMatcherLogicSchema>;
// Future logic schemas will be added to this union, e.g.:
// const EligibilityLogicSchema = z.object({ quizType: z.literal('eligibility'), ... });

// Assessment / Benchmark
export const AssessmentBenchmarkRubricSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('default') }),
  z.object({
    mode: z.literal('custom'),
    prompt: z
      .string()
      .min(1)
      .max(4000)
      .refine(s => /\S/.test(s), {
        message: 'prompt must contain at least one non-whitespace character',
      }),
  }),
]);

export type AssessmentBenchmarkRubric = z.infer<
  typeof AssessmentBenchmarkRubricSchema
>;

export const AssessmentBenchmarkBenchmarkSchema = z.object({
  id: z.string(),
  name: z
    .string()
    .min(1)
    .refine(s => /\S/.test(s), {
      message: 'name must contain at least one non-whitespace character',
    }),
  description: z.string().optional(),
  associatedQuestions: z
    .array(z.string())
    .refine(arr => new Set(arr).size === arr.length, {
      message: 'associatedQuestions must be unique',
    })
    .default([]),
  scoringRange: z
    .object({ min: z.number().finite(), max: z.number().finite() })
    .refine(v => v.max > v.min, {
      message: 'scoringRange.max must be greater than scoringRange.min',
    }),
  rubric: AssessmentBenchmarkRubricSchema.default({ mode: 'default' }),
});

export type AssessmentBenchmarkBenchmark = z.infer<
  typeof AssessmentBenchmarkBenchmarkSchema
>;

const OutputTemplatePresetSchema = z.enum(['scorecard-table', 'bar-chart']);

export const AssessmentBenchmarkLogicSchema = z.object({
  quizType: z.literal('assessment-benchmark'),
  benchmarks: z
    .array(AssessmentBenchmarkBenchmarkSchema)
    .min(3)
    .max(8)
    .superRefine((bms, ctx) => {
      const ids = new Set<string>();
      bms.forEach((b, idx) => {
        if (ids.has(b.id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `duplicate benchmark id "${b.id}"`,
            path: [idx, 'id'],
          });
        }
        ids.add(b.id);
      });
    }),
  synthesisPrompt: z
    .string()
    .min(1)
    .max(4000)
    .refine(s => /\S/.test(s), {
      message:
        'synthesisPrompt must contain at least one non-whitespace character',
    }),
  // Allow presets or a custom markdown template
  outputTemplate: z.union([
    OutputTemplatePresetSchema,
    z
      .string()
      .min(1)
      .max(8000)
      .refine(s => /\S/.test(s), {
        message: 'outputTemplate must be a non-empty string',
      }),
  ]),
  // Optional nested eligibility rules used across modes (authoring convenience)
  eligibility: EligibilitySchema.optional(),
});
export type AssessmentBenchmarkLogic = z.infer<
  typeof AssessmentBenchmarkLogicSchema
>;

// Diagnostic (Problem Finder)
export const DiagnosticThemeSchema = z.object({
  id: z.string(),
  name: z
    .string()
    .min(1)
    .refine(s => /\S/.test(s), {
      message: 'name must contain at least one non-whitespace character',
    }),
  description: z
    .string()
    .min(1)
    .refine(s => /\S/.test(s), {
      message: 'description must contain at least one non-whitespace character',
    }),
  examples: z.array(z.string()).optional(),
});
export type DiagnosticTheme = z.infer<typeof DiagnosticThemeSchema>;

export const DiagnosticLogicSchema = z.object({
  quizType: z.literal('diagnostic'),
  themes: z
    .array(DiagnosticThemeSchema)
    .min(3, { message: 'must include between 3 and 7 themes' })
    .max(7, { message: 'must include between 3 and 7 themes' }),
  instruction: z
    .string()
    .max(4000)
    .refine(s => /\S/.test(s), {
      message: 'instruction must contain at least one non-whitespace character',
    })
    .optional(),
});
export type DiagnosticLogic = z.infer<typeof DiagnosticLogicSchema>;

// Eligibility logic (authoring + runtime)
export const EligibilityOutcomeSchema = z.object({
  id: z.string(),
  name: z
    .string()
    .min(1)
    .refine(s => /\S/.test(s), {
      message: 'name must contain at least one non-whitespace character',
    }),
});
export type EligibilityOutcome = z.infer<typeof EligibilityOutcomeSchema>;

export const EligibilityAIRouterSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('default') }),
  z.object({
    mode: z.literal('custom'),
    prompt: z
      .string()
      .min(1)
      .max(4000)
      .refine(s => /\S/.test(s), {
        message: 'prompt must contain at least one non-whitespace character',
      }),
  }),
]);
export type EligibilityAIRouter = z.infer<typeof EligibilityAIRouterSchema>;

export const EligibilityQuestionOverrideRuleSchema = z.object({
  op: EligibilityRuleOpSchema,
  value: z.union([z.string(), z.number(), z.array(z.string())]),
  outcomeId: z.string(),
  shortCircuit: z.boolean().optional(),
});
export type EligibilityQuestionOverrideRule = z.infer<
  typeof EligibilityQuestionOverrideRuleSchema
>;

export const EligibilityQuestionOverrideSchema = z.object({
  questionId: z.string(),
  rules: z.array(EligibilityQuestionOverrideRuleSchema),
});
export type EligibilityQuestionOverride = z.infer<
  typeof EligibilityQuestionOverrideSchema
>;

const EligibilityLogicSchema = z.object({
  quizType: z.literal('eligibility'),
  outcomes: z
    .array(EligibilityOutcomeSchema)
    .min(1, { message: 'at least one outcome must be defined' }),
  aiRouter: EligibilityAIRouterSchema,
  // Optional per-question override rules used for non-choice questions or complex mappings
  questionOverrides: z.array(EligibilityQuestionOverrideSchema).default([]),
});

const PersonalityQuizLogicSchema = z.object({
  quizType: z.literal('personality-quiz'),
});

const CalculatorEstimatorLogicSchema = z.object({
  quizType: z.literal('calculator-estimator'),
});

export const LogicSchema = z.discriminatedUnion('quizType', [
  PlanMatcherLogicSchema,
  AssessmentBenchmarkLogicSchema,
  DiagnosticLogicSchema,
  EligibilityLogicSchema,
  PersonalityQuizLogicSchema,
  CalculatorEstimatorLogicSchema,
]);

const PlanMatcherLogicDraftSchema = PlanMatcherLogicSchema.extend({
  products: PlanMatcherLogicSchema.shape.products.optional(),
  aiRouter: PlanMatcherLogicSchema.shape.aiRouter.optional(),
});

// Draft: relaxed constraints for authoring (allow partial/incomplete items)
const AssessmentBenchmarkBenchmarkDraftSchema =
  AssessmentBenchmarkBenchmarkSchema.extend({
    name: z.string().optional(),
    description: z.string().optional(),
    associatedQuestions: z.array(z.string()).optional().default([]),
    scoringRange:
      AssessmentBenchmarkBenchmarkSchema.shape.scoringRange.optional(),
    rubric: AssessmentBenchmarkRubricSchema.optional(),
  });

const AssessmentBenchmarkLogicDraftSchema = z.object({
  quizType: z.literal('assessment-benchmark'),
  // Allow 0..8 during drafting; max aligns with UI cap
  benchmarks: z
    .array(AssessmentBenchmarkBenchmarkDraftSchema)
    .max(8)
    .optional(),
  synthesisPrompt: z.string().max(4000).optional(),
  outputTemplate: AssessmentBenchmarkLogicSchema.shape.outputTemplate
    .optional()
    .default('scorecard-table'),
  eligibility: EligibilitySchema.optional(),
});

// Draft version: relaxed, all optional, allow 0..7 themes and partial theme items
const DiagnosticThemeDraftSchema = DiagnosticThemeSchema.extend({
  name: z.string().optional(),
  description: z.string().optional(),
  examples: z.array(z.string()).optional(),
});
const DiagnosticLogicDraftSchema = z.object({
  quizType: z.literal('diagnostic'),
  themes: z.array(DiagnosticThemeDraftSchema).max(7).optional(),
  instruction: z.string().max(4000).optional(),
});

const EligibilityLogicDraftSchema = EligibilityLogicSchema.extend({
  outcomes: EligibilityLogicSchema.shape.outcomes.optional(),
  aiRouter: EligibilityLogicSchema.shape.aiRouter.optional(),
});

const PersonalityQuizLogicDraftSchema = PersonalityQuizLogicSchema;

const CalculatorEstimatorLogicDraftSchema = CalculatorEstimatorLogicSchema;

// Future draft schemas belong here too
export const LogicDraftSchema = z.discriminatedUnion('quizType', [
  PlanMatcherLogicDraftSchema,
  AssessmentBenchmarkLogicDraftSchema,
  DiagnosticLogicDraftSchema,
  EligibilityLogicDraftSchema,
  PersonalityQuizLogicDraftSchema,
  CalculatorEstimatorLogicDraftSchema,
]);

// Config (C)
export const LeadSchema = z
  .object({
    // Built-in selectable fields
    fields: z.array(
      z.enum(['email', 'firstName', 'lastName', 'fullName', 'phone', 'address'])
    ),
    // Optional custom fields supplied by authors
    customFields: z.array(CustomFieldSchema).optional(),
    marketingConsent: z
      .object({ label: z.string(), required: z.boolean() })
      .optional(),
    privacyLink: z.string().url().optional(),
  })
  .refine(
    (lead: {
      fields: Array<
        'email' | 'firstName' | 'lastName' | 'fullName' | 'phone' | 'address'
      >;
      customFields?: Array<unknown>;
    }) => lead.fields.length > 0 || (lead.customFields?.length ?? 0) > 0,
    {
      message: 'lead must include at least one built-in field or custom field',
    }
  );

export const LoadingSchema = z.object({ aiCopy: z.string() });

export const LeadScoringSchema = z.object({
  enabled: z.boolean(),
  scale: z
    .object({ min: z.number().int(), max: z.number().int() })
    .refine(v => v.max > v.min, {
      message: 'leadScoring.scale.max must be greater than scale.min',
    }),
  prompt: z.object({
    system: z.string().max(4000),
    userTemplate: createUserTemplateSchema([
      ...allowedPromptTokensBase,
      'min',
      'max',
    ]),
  }),
  model: z.string(),
});

export const SPACE_MIN = 0.8;
export const SPACE_MAX = 1.3;

// Quiz visual theme
export const QuizThemeSchema = z.object({
  primaryColor: hex('primaryColor'),
  primaryForegroundColor: hex('primaryForegroundColor').optional(),
  textColor: hex('textColor'),
  backgroundColor: hex('backgroundColor'),
  messageBackgroundColor: hex('messageBackgroundColor').optional(),
  fontFamily: z.string().min(1).max(200),
  fontScale: z.union([
    z.enum(['sm', 'md', 'lg', 'xl']),
    z.number().min(0.8).max(1.3),
  ]),
  spaceScale: z.array(z.number().min(0.8).max(1.3)).default([1]),
  radius: z.union([z.enum(['sm', 'md', 'lg']), z.number().min(0).max(64)]),
});
export type QuizTheme = z.infer<typeof QuizThemeSchema>;

export const DEFAULT_QUIZ_THEME: QuizTheme = {
  primaryColor: '#4F46E5',
  primaryForegroundColor: '#FFFFFF',
  textColor: '#111827',
  backgroundColor: '#FFFFFF',
  messageBackgroundColor: '#F9FAFB',
  fontFamily:
    'Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"',
  fontScale: 'md',
  spaceScale: [1],
  radius: 'md',
} as const;

export const ConfigSchema = z.object({
  brandColor: hex('brandColor').optional(),
  welcome: z.object({ title: z.string(), bodyMarkdown: z.string() }).optional(),
  lead: LeadSchema.optional(),
  loading: LoadingSchema.optional(),
  leadScoring: LeadScoringSchema.optional(),
  logoStorageId: zid('_storage').optional(),
  theme: QuizThemeSchema,
});

// Shared content blocks
const BaseProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  imageUrl: z.string().url().optional(),
  tags: z.array(z.string()).optional(),
});

const ItemProductSchema = BaseProductSchema.extend({
  type: z.literal('item'),
  price: z.number().nonnegative(),
  currency: z.string(),
  url: z.string().url().optional(),
});

const SubscriptionProductSchema = BaseProductSchema.extend({
  type: z.literal('subscription'),
  currency: z.string(),
  monthlyPrice: z.number().nonnegative().optional(),
  annualPrice: z.number().nonnegative().optional(),
}).refine(v => v.monthlyPrice !== undefined || v.annualPrice !== undefined, {
  message: 'subscription requires at least one of monthlyPrice or annualPrice',
});

export const ProductSchema = z.union([
  ItemProductSchema,
  SubscriptionProductSchema,
]);
export type Product = z.infer<typeof ProductSchema>;

export const SourceSchema = z.object({
  url: z.string().url(),
  why: z.string(),
  title: z.string().optional(),
  snippet: z.string().optional(),
});
export type Source = z.infer<typeof SourceSchema>;

// Draft/Release payloads
// Q — Question set (ordered). See `QuestionSchema` for shape.
// L — Logic layer that maps answers to a result (modes, scoring, eligibility, prompts).
// C — Configuration for presentation (branding, welcome copy, lead collection, optional lead scoring).
//
// Draft vs Release:
// - Draft: working copy while authoring; allows partial config (C is partial, results optional) and looser invariants.
// - Release: immutable snapshot used at runtime; enforces publish-time invariants (e.g., outcomes/prompt presence per mode).
export const QuizDraftPayloadSchema = z.object({
  Q: z.array(QuestionSchema),
  L: LogicDraftSchema,
  C: ConfigSchema.partial().extend({ theme: QuizThemeSchema }),
  sources: z.array(SourceSchema).optional(),
  results: ResultsDraftSchema.optional(),
});

export type QuizDraftPayload = z.infer<typeof QuizDraftPayloadSchema>;

export const QuizReleasePayloadSchema = z
  .object({
    // Q — ordered questions; must be non-empty for a Release
    Q: z.array(QuestionSchema).min(1),
    L: LogicSchema,
    C: ConfigSchema,
    sources: z.array(SourceSchema).optional(),
    results: ResultsSchema,
  })
  .superRefine(
    (
      val: {
        Q: Array<unknown>;
        L: { quizType: QuizType };
        C: Record<string, unknown>;
      },
      ctx: z.RefinementCtx
    ) => {
      // Block publishing for not-yet-supported quiz types
      if (UNSUPPORTED_QUIZ_TYPES.includes(val.L.quizType)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['L', 'quizType'],
          message: 'This quiz type is coming soon and cannot be published yet.',
        });
      }

      // Cross-field checks, organized by concern
      refineQuestions(val, ctx);
      refineAssessment(val, ctx);
      refineEligibility(val, ctx);
    }
  );

export type QuizReleasePayload = z.infer<typeof QuizReleasePayloadSchema>;

// Submissions & results (runtime)
export const SubmissionResultBaseSchema = z.object({
  renderedMarkdown: z.string(),
  cacheHit: z.boolean().optional(),
});

export const GeneratedSubmissionResultSchema =
  SubmissionResultBaseSchema.extend({
    genModel: z.string().optional(),
    genLatencyMs: z.number().optional(),
    promptHash: z.string().optional(),
    tokenUsage: z
      .object({ inputTokens: z.number(), outputTokens: z.number() })
      .optional(),
    productPick: z
      .object({ productId: z.string(), why: z.string() })
      .optional(),
  }).strict();

export const SubmissionResultSchema = GeneratedSubmissionResultSchema;
export type SubmissionResult = z.infer<typeof SubmissionResultSchema>;

// Re-exports for validators
export { validateReleasePayload } from './validators/validate-release-payload';
export { validateSubmissionResult } from './validators/validate-submission-result';
export * from './shared';
export * from './onboarding';
export type {
  Answer,
  SingleAnswer,
  MultiAnswer,
  LikertAnswer,
  TextAnswer,
  NumberAnswer,
  AnswerValidation,
} from './validators/validate-answer';
export {
  isQuestionSkippable,
  validateAnswerForQuestion,
  NumberInputSchema,
} from './validators/validate-answer';

export { formatAnswerForDisplay } from './validators/format-answer';
