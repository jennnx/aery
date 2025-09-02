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
 * - C (Config): presentation settings (brand color, welcome, lead gate, etc.)
 */
import { z } from 'zod';
import { CustomFieldSchema } from './shared';

// Enums / literals
export const ResultsModeSchema = z.enum([
  'static-predefined',
  'ai-predefined',
  'ai-generated',
]);
export type ResultsMode = z.infer<typeof ResultsModeSchema>;

export const ScoringModeSchema = z.enum(['majority', 'points']);
export type ScoringMode = z.infer<typeof ScoringModeSchema>;

// Placeholder allowlist for prompts in docs/quiz-data-model.md
// Extended to include {result} for lead scoring and other templates per spec.
const AllowedPlaceholderSchema = z.enum([
  'answers',
  'businessProfile',
  'goal',
  'products',
  'eligibilityRules',
  'result',
]);

// Utility: validate placeholders in a template string like "Using {answers} ..."
export const UserTemplateSchema = z
  .string()
  .max(20000)
  .refine((s: string) => {
    const matches: Array<string> = [...s.matchAll(/\{([^}]+)\}/g)].map(
      m => m[1] ?? ''
    );
    return matches.every(m =>
      (AllowedPlaceholderSchema.options as ReadonlyArray<string>).includes(m)
    );
  }, 'Unsupported placeholder detected in userTemplate');

// Questions
const QuestionBaseSchema = z.object({
  id: z.string(),
  type: z.enum(['single', 'multi', 'likert', 'shortText']),
  prompt: z.string(),
  hintText: z.string().optional(),
  required: z.boolean(),
});

const SingleQuestionSchema = QuestionBaseSchema.extend({
  type: z.literal('single'),
  // Accept an empty validation object for drafts
  validation: z.object({}).optional(),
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
    .superRefine((v, ctx) => {
      if (
        v.minSelections !== undefined &&
        v.maxSelections !== undefined &&
        v.maxSelections < v.minSelections
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['maxSelections'],
          message: 'maxSelections must be >= minSelections',
        });
      }
    }),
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
        if (!(v.min >= 1 && v.min <= 5)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['min'],
            message: 'Likert min must be within [1,5]',
          });
        }
      }
      if (v.max !== undefined) {
        if (!(v.max >= 1 && v.max <= 5)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['max'],
            message: 'Likert max must be within [1,5]',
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
    }),
});

// Short text now supports subtypes to simplify numeric vs text handling
// subtype = "text" uses string length/pattern validation
// subtype = "number" uses numeric min/max (optionally integer)
const ShortTextQuestionSchema = QuestionBaseSchema.extend({
  type: z.literal('shortText'),
  subtype: z.enum(['text', 'number']),
  validation: z
    .object({
      // For subtype "text"
      minLength: z.number().int().min(0).optional(),
      maxLength: z.number().int().min(0).optional(),
      pattern: z.string().optional(),
      // For subtype "number"
      minValue: z.number().optional(),
      maxValue: z.number().optional(),
      integer: z.boolean().optional(),
    })
    .superRefine(() => {
      // subtype coupling validated at the question level below
    }),
  placeholder: z.string().optional(),
}).superRefine((q, ctx) => {
  if (q.subtype === 'text') {
    // Only check relationship if both bounds provided
    if (
      q.validation.minLength !== undefined &&
      q.validation.maxLength !== undefined &&
      q.validation.maxLength < q.validation.minLength
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['validation', 'maxLength'],
        message: 'validation.maxLength must be >= validation.minLength',
      });
    }
    // Validate that provided pattern compiles
    if (q.validation.pattern !== undefined) {
      try {
        void new RegExp(q.validation.pattern);
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['validation', 'pattern'],
          message: 'validation.pattern must be a valid regular expression',
        });
      }
    }
    // Disallow number-only fields for text subtype
    if (
      q.validation.minValue !== undefined ||
      q.validation.maxValue !== undefined ||
      q.validation.integer !== undefined
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['validation'],
        message:
          'shortText(text) must not include numeric validation fields (minValue, maxValue, integer)',
      });
    }
  } else if (q.subtype === 'number') {
    // numeric subtype: ensure numeric fields are coherent
    if (
      q.validation.minValue !== undefined &&
      q.validation.maxValue !== undefined &&
      q.validation.maxValue < q.validation.minValue
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['validation', 'maxValue'],
        message: 'validation.maxValue must be >= validation.minValue',
      });
    }
    // Disallow text-only fields for number subtype
    if (
      q.validation.minLength !== undefined ||
      q.validation.maxLength !== undefined ||
      q.validation.pattern !== undefined
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['validation'],
        message:
          'shortText(number) must not include text validation fields (minLength, maxLength, pattern)',
      });
    }
  }
});

export const QuestionSchema = z.union([
  SingleQuestionSchema,
  MultiQuestionSchema,
  LikertQuestionSchema,
  ShortTextQuestionSchema,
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

export const AICheckSchema = z.object({
  questionId: z.string(),
  prompt: z.string(),
  model: z.string(),
});

export const EligibilitySchema = z.object({
  logic: z.enum(['AND', 'OR']),
  rules: z.array(EligibilityRuleSchema).default([]),
  aiChecks: z.array(AICheckSchema).default([]),
});

export const ScoringSchema = z.object({ mode: ScoringModeSchema });

export const ResultsConfigSchema = z.object({
  outcomes: z
    .array(
      z.object({ id: z.string(), title: z.string(), markdownBody: z.string() })
    )
    .optional(),
  ineligible: z
    .object({ title: z.string(), markdownBody: z.string() })
    .optional(),
  aiPredefined: z.object({ routerPrompt: z.string() }).optional(),
  aiGenerated: z
    .object({
      prompt: z.object({
        system: z.string(),
        userTemplate: UserTemplateSchema,
      }),
    })
    .optional(),
});

export const LogicSchema = z.object({
  results: z.object({ mode: ResultsModeSchema }),
  scoring: ScoringSchema.optional(),
  eligibility: EligibilitySchema.optional(),
});

// Config (C)
export const LeadGateSchema = z
  .object({
    enabled: z.boolean(),
    required: z.boolean(),
    // Built-in selectable fields; "fullName" added and "name" replaced.
    fields: z.array(
      z.enum(['email', 'firstName', 'lastName', 'fullName', 'phone', 'address'])
    ),
    // Lead form headline/label shown above inputs
    formText: z
      .string()
      .min(1)
      .refine(s => /\S/.test(s), {
        message: 'formText must contain at least one non-whitespace character',
      }),
    // Optional custom fields supplied by authors
    customFields: z.array(CustomFieldSchema).optional(),
    // Placement control: show the lead gate before the question at this zero-based index.
    // Use JSON-safe sentinel: null means "after the final question" (default).
    // When provided, must be an integer in [0, Q.length - 1] (validated at publish), or null.
    leadGateShowBeforeIndex: z
      .union([z.number().int().min(0), z.null()])
      .default(null),
    marketingConsent: z
      .object({ label: z.string(), required: z.boolean() })
      .optional(),
    privacyLink: z.string().url().optional(),
  })
  .refine(
    (lg: {
      enabled: boolean;
      fields: Array<
        'email' | 'firstName' | 'lastName' | 'fullName' | 'phone' | 'address'
      >;
      customFields?: Array<unknown>;
    }) =>
      !lg.enabled || lg.fields.length > 0 || (lg.customFields?.length ?? 0) > 0,
    {
      message:
        'leadGate must include at least one built-in field or custom field when enabled',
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
  prompt: z.object({ system: z.string(), userTemplate: UserTemplateSchema }),
  model: z.string(),
});

export const ConfigSchema = z.object({
  brandColor: z.string(),
  welcome: z.object({ title: z.string(), bodyMarkdown: z.string() }),
  leadGate: LeadGateSchema.optional(),
  loading: LoadingSchema.optional(),
  leadScoring: LeadScoringSchema.optional(),
});

// Shared content blocks
const BaseProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  shortDescription: z.string().optional(),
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
// C — Configuration for presentation (branding, welcome copy, optional lead gate & lead scoring).
//
// Draft vs Release:
// - Draft: working copy while authoring; allows partial config (C is partial, results optional) and looser invariants.
// - Release: immutable snapshot used at runtime; enforces publish-time invariants (e.g., outcomes/prompt presence per mode).
export const QuizDraftPayloadSchema = z.object({
  Q: z.array(QuestionSchema),
  L: LogicSchema.extend({
    // Looser in draft: allow omissions; enforcement happens at publish using release schema
  }),
  C: ConfigSchema.partial(),
  results: ResultsConfigSchema.optional(),
  products: z.array(ProductSchema).optional(),
  sources: z.array(SourceSchema).optional(),
  // Metadata is strictly-typed in the release schema, left intentionally loose in draft.
  metadata: z.object({}).passthrough().optional(),
});

export type QuizDraftPayload = z.infer<typeof QuizDraftPayloadSchema>;

export const QuizReleasePayloadSchema = z
  .object({
    // Q — ordered questions; must be non-empty for a Release
    Q: z.array(QuestionSchema).min(1),
    L: LogicSchema.superRefine(
      (
        val: { results: { mode: ResultsMode }; scoring?: unknown },
        ctx: z.RefinementCtx
      ) => {
        const mode: ResultsMode = val.results.mode;
        if (mode === 'static-predefined') {
          if (!val.scoring)
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: 'scoring is required for static-predefined',
            });
        } else {
          if (val.scoring)
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: 'scoring must not be present for AI modes',
            });
        }
      }
    ),
    C: ConfigSchema,
    results: ResultsConfigSchema,
    products: z.array(ProductSchema).optional(),
    sources: z.array(SourceSchema).optional(),
    metadata: z.object({
      version: z.number().int(),
      publishedAt: z.number().int(),
      publishedBy: z.string(),
      goal: z.enum([
        'generate-leads',
        'match-product',
        'generate-buzz',
        'determine-eligibility',
      ]),
    }),
  })
  .superRefine(
    (
      val: {
        L: { results: { mode: ResultsMode } };
        results: {
          outcomes?: Array<unknown> | undefined;
          aiPredefined?: unknown;
          aiGenerated?: unknown;
        };
        Q: Array<unknown>;
        C: {
          leadGate?: {
            enabled?: boolean;
            leadGateShowBeforeIndex?: number | null;
          };
        };
      },
      ctx: z.RefinementCtx
    ) => {
      const mode: ResultsMode = val.L.results.mode;
      const outcomes = val.results.outcomes;
      const aiPre = val.results.aiPredefined;
      const aiGen = val.results.aiGenerated;
      if (mode === 'static-predefined') {
        if (!outcomes || outcomes.length === 0)
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'outcomes required for static-predefined',
          });
        if (aiPre || aiGen)
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'AI prompt fields not allowed for static-predefined',
          });
      }
      if (mode === 'ai-predefined') {
        if (!outcomes || outcomes.length === 0)
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'outcomes required for ai-predefined',
          });
        if (!aiPre)
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'aiPredefined.routerPrompt required for ai-predefined',
          });
      }
      if (mode === 'ai-generated') {
        if (outcomes)
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'outcomes must not be defined for ai-generated',
          });
        if (!aiGen)
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'aiGenerated.prompt required for ai-generated',
          });
      }

      // Lead gate placement validation: when enabled, index must be within [0, Q.length - 1],
      // unless it is null (default => after last question).
      const lead = val.C.leadGate;
      if (lead?.enabled) {
        const idx = lead.leadGateShowBeforeIndex ?? null;
        if (idx !== null) {
          const qLen = Array.isArray(val.Q) ? val.Q.length : 0;
          if (
            !(Number.isInteger(idx) && idx >= 0 && idx <= Math.max(0, qLen - 1))
          ) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['C', 'leadGate', 'leadGateShowBeforeIndex'],
              message:
                'leadGateShowBeforeIndex must be an integer within [0, Q.length - 1] when leadGate.enabled is true, or null (after last question)',
            });
          }
        }
      }
    }
  );

export type QuizReleasePayload = z.infer<typeof QuizReleasePayloadSchema>;

// Submissions & results (runtime)
export const SubmissionResultBaseSchema = z.object({
  renderedMarkdown: z.string(),
  cacheHit: z.boolean().optional(),
});

export const StaticPredefinedResultSchema = SubmissionResultBaseSchema.extend({
  mode: z.literal('static-predefined'),
  outcomeId: z.string(),
  outcomeTitle: z.string(),
  scoringDetails: z
    .object({ mode: ScoringModeSchema, scores: z.record(z.number()) })
    .optional(),
}).strict();

export const AIPredefinedResultSchema = SubmissionResultBaseSchema.extend({
  mode: z.literal('ai-predefined'),
  outcomeId: z.string(),
  outcomeTitle: z.string(),
  routerModel: z.string(),
  routerLatencyMs: z.number(),
  promptHash: z.string(),
  routerTokenUsage: z.object({
    inputTokens: z.number(),
    outputTokens: z.number(),
  }),
}).strict();

export const AIGeneratedResultSchema = SubmissionResultBaseSchema.extend({
  mode: z.literal('ai-generated'),
  genModel: z.string(),
  genLatencyMs: z.number(),
  promptHash: z.string(),
  tokenUsage: z.object({ inputTokens: z.number(), outputTokens: z.number() }),
  productPick: z.object({ productId: z.string(), why: z.string() }).optional(),
}).strict();

export const SubmissionResultSchema = z.discriminatedUnion('mode', [
  StaticPredefinedResultSchema,
  AIPredefinedResultSchema,
  AIGeneratedResultSchema,
]);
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
  ShortTextTextAnswer,
  ShortTextNumberAnswer,
  AnswerValidation,
} from './validators/validate-answer';
export {
  isQuestionSkippable,
  validateAnswerForQuestion,
  NumberInputSchema,
} from './validators/validate-answer';
