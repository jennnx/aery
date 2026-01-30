/**
 * Aery Quiz Types (v0)
 *
 * For concepts and the full data model, see docs/quiz-data-model.md.
 *
 * Quick glossary:
 * - Q (Questions): ordered list of question objects the respondent answers
 * - R (Results): prompt that shapes the generated result
 * - C (Config): presentation settings (brand color, welcome, lead collection, etc.)
 */

import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { SPACE_MAX, SPACE_MIN } from './constants';
import { DEFAULT_RESULTS_MODE, DEFAULT_RESULTS_MODEL } from './defaults';
import { createDefaultWelcomeScreen, createUserTemplateSchema, hex } from './helpers';
import { QuestionDraftSchema, QuestionReleaseSchema } from './questions';
import { refineQuestions } from './validators/release/refine-questions';

// ============================================================================
// SHARED VALIDATORS
// ============================================================================

const allowedPromptTokensBase = ['answers', 'businessProfile', 'goal', 'result'] as const;

export const UserTemplateSchema = createUserTemplateSchema(allowedPromptTokensBase);

// ============================================================================
// RESULTS (R) - Generated personalized quiz results
// ============================================================================

const ResultsModelValues = [
  'GROK_4_1_FAST',
  'GPT_5_2',
  'GEMINI_3_PRO',
  'GEMINI_3_FLASH',
  'CLAUDE_SONNET_4_5',
] as const;
export const RESULTS_MODEL_VALUES = ResultsModelValues;
export const ResultsModelSchema = z.enum(ResultsModelValues);
export type ResultsModel = z.infer<typeof ResultsModelSchema>;
export const coerceResultsModel = (value?: unknown): ResultsModel => {
  if (typeof value === 'string' && RESULTS_MODEL_VALUES.includes(value as ResultsModel)) {
    return value as ResultsModel;
  }
  return DEFAULT_RESULTS_MODEL;
};

// ----------------------------------------------------------------------------
// Results mode schema (simple vs full)
// ----------------------------------------------------------------------------

const ResultsModeValues = ['simple', 'full'] as const;
export const RESULTS_MODE_VALUES = ResultsModeValues;
export const ResultsModeSchema = z.enum(ResultsModeValues);
export type ResultsMode = z.infer<typeof ResultsModeSchema>;

export const coerceResultsMode = (value?: unknown): ResultsMode => {
  if (typeof value === 'string' && RESULTS_MODE_VALUES.includes(value as ResultsMode)) {
    return value as ResultsMode;
  }
  return DEFAULT_RESULTS_MODE;
};

// ----------------------------------------------------------------------------
// Results link schema
// ----------------------------------------------------------------------------

const ResultsLinkBaseSchema = z.object({
  id: z.string(),
  description: z.string(),
  url: z.string(),
});

// ----------------------------------------------------------------------------
// Results image schema
// ----------------------------------------------------------------------------

const ResultsImageBaseSchema = z.object({
  storageId: zid('_storage'),
  description: z.string(),
});

// ----------------------------------------------------------------------------
// Results document schema
// ----------------------------------------------------------------------------

const ResultsDocumentBaseSchema = z.object({
  storageId: zid('_storage'),
  name: z.string(),
});

// ----------------------------------------------------------------------------
// Results schemas
// ----------------------------------------------------------------------------

const ResultsBaseSchema = z.object({
  mode: ResultsModeSchema.default(DEFAULT_RESULTS_MODE),
  model: ResultsModelSchema.default(DEFAULT_RESULTS_MODEL),
  summary: z.string().optional(),
  hashForSummary: z.string().optional(),
  /**
   * High-level description of what kind of result the AI should generate.
   * This is the primary authoring surface going forward.
   */
  outputInstructions: z.string().default(''),
  /**
   * Additional, specific instructions that should override other guidance.
   * (Exposed in UI as "Additional instructions".)
   */
  customInstructions: z.string(),
  links: z.array(ResultsLinkBaseSchema),
  images: z.array(ResultsImageBaseSchema),
  documents: z.array(ResultsDocumentBaseSchema),
});

export const ResultsDraftSchema = ResultsBaseSchema.omit({
  mode: true,
  outputInstructions: true,
  customInstructions: true,
  links: true,
  images: true,
  documents: true,
})
  .partial()
  .extend({
    mode: ResultsModeSchema.default(DEFAULT_RESULTS_MODE),
    model: ResultsModelSchema.default(DEFAULT_RESULTS_MODEL),
    outputInstructions: z.string().default(''),
    customInstructions: z.string().default(''),
    links: z.array(ResultsLinkBaseSchema).default([]),
    images: z.array(ResultsImageBaseSchema).default([]),
    documents: z.array(ResultsDocumentBaseSchema).default([]),
  });
export type ResultsDraft = z.infer<typeof ResultsDraftSchema>;

export const ResultsReleaseSchema = ResultsBaseSchema.superRefine((val, ctx) => {
  // Validate that each link has non-empty description and valid URL
  val.links.forEach((link, index) => {
    if (!link.description || !/\S/.test(link.description)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['links', index, 'description'],
        message:
          'link description is required and must contain at least one non-whitespace character',
      });
    }
    if (!link.url || !/\S/.test(link.url)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['links', index, 'url'],
        message: 'link url is required and must contain at least one non-whitespace character',
      });
    }
    // Validate URL format
    try {
      new URL(link.url);
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['links', index, 'url'],
        message: 'link url must be a valid URL',
      });
    }
  });

  // Validate that each image has non-empty description
  val.images.forEach((image, index) => {
    if (!image.description || !/\S/.test(image.description)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['images', index, 'description'],
        message:
          'image description is required and must contain at least one non-whitespace character',
      });
    }
  });

  // Validate that documents array has max 10 items
  if (val.documents.length > 10) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['documents'],
      message: 'documents array cannot contain more than 10 items',
    });
  }

  // Validate that each document has non-empty name
  val.documents.forEach((document, index) => {
    if (!document.name || !/\S/.test(document.name)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['documents', index, 'name'],
        message: 'document name is required and must contain at least one non-whitespace character',
      });
    }
  });
});

export type ResultsRelease = z.infer<typeof ResultsReleaseSchema>;
export type ResultsLink = z.infer<typeof ResultsLinkBaseSchema>;
export type ResultsImage = z.infer<typeof ResultsImageBaseSchema>;
export type ResultsDocument = z.infer<typeof ResultsDocumentBaseSchema>;

// ============================================================================
// CONFIG (C) - Quiz presentation and settings
// ============================================================================

// ----------------------------------------------------------------------------
// Branding and visual theme
// ----------------------------------------------------------------------------

/**
 * @deprecated Assistant logo is no longer used in the quiz UI.
 * Kept for backward compatibility with existing quiz payloads.
 */
const AssistantLogoSparkleBaseSchema = z.object({
  type: z.literal('sparkle'),
});

/**
 * @deprecated Assistant logo is no longer used in the quiz UI.
 * Kept for backward compatibility with existing quiz payloads.
 */
const AssistantLogoInitialsBaseSchema = z.object({
  type: z.literal('initials'),
  initials: z.string().min(1).max(2).default('AE'),
});

/**
 * @deprecated Assistant logo is no longer used in the quiz UI.
 * Kept for backward compatibility with existing quiz payloads.
 */
const AssistantLogoImageBaseSchema = z.object({
  type: z.literal('image'),
  imageStorageId: zid('_storage').optional(),
});

/**
 * @deprecated Assistant logo is no longer used in the quiz UI.
 * Kept for backward compatibility with existing quiz payloads.
 */
const AssistantLogoNoneBaseSchema = z.object({
  type: z.literal('none'),
});

/**
 * @deprecated Assistant logo is no longer used in the quiz UI.
 * Kept for backward compatibility with existing quiz payloads.
 */
export const AssistantLogoDraftSchema = z.discriminatedUnion('type', [
  AssistantLogoSparkleBaseSchema,
  AssistantLogoInitialsBaseSchema,
  AssistantLogoImageBaseSchema,
  AssistantLogoNoneBaseSchema,
]);

/**
 * @deprecated Assistant logo is no longer used in the quiz UI.
 * Kept for backward compatibility with existing quiz payloads.
 */
export const AssistantLogoReleaseSchema = z.discriminatedUnion('type', [
  AssistantLogoSparkleBaseSchema,
  AssistantLogoInitialsBaseSchema,
  AssistantLogoImageBaseSchema.extend({ imageStorageId: zid('_storage') }),
  AssistantLogoNoneBaseSchema,
]);

// ----------------------------------------------------------------------------
// Business logo schema
// ----------------------------------------------------------------------------

const BusinessLogoBaseSchema = z.object({
  enabled: z.boolean(),
  placement: z.enum(['top-left', 'top-right']),
  imageStorageId: zid('_storage').optional(),
});

export const BusinessLogoDraftSchema = BusinessLogoBaseSchema;

export const BusinessLogoReleaseSchema = BusinessLogoBaseSchema.superRefine((val, ctx) => {
  // Only validate: if enabled, image must be provided
  if (val.enabled && !val.imageStorageId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['imageStorageId'],
      message: 'imageStorageId is required when business logo is enabled',
    });
  }
  // Allow imageStorageId to persist when disabled so users can toggle freely
});

// ----------------------------------------------------------------------------
// Social sharing / Open Graph
// ----------------------------------------------------------------------------

const SocialPreviewOgImageSchema = z.object({
  storageId: zid('_storage'),
});

export const SocialPreviewSchema = z.object({
  ogImage: SocialPreviewOgImageSchema.optional(),
});

export const QuizThemeSchema = z.object({
  primaryColor: hex('primaryColor'),
  primaryForegroundColor: hex('primaryForegroundColor').optional(),
  textColor: hex('textColor'),
  backgroundColor: hex('backgroundColor'),
  fontFamily: z.string().min(1).max(200),
  fontScale: z.union([z.enum(['sm', 'md', 'lg', 'xl']), z.number().min(0.8).max(1.3)]),
  spaceScale: z.array(z.number().min(SPACE_MIN).max(SPACE_MAX)).default([0.9]),
  radius: z.union([z.enum(['sm', 'md', 'lg']), z.number().min(0).max(64)]),
});
export type QuizTheme = z.infer<typeof QuizThemeSchema>;

// ----------------------------------------------------------------------------
// Welcome screen
// ----------------------------------------------------------------------------

const WelcomeScreenImageStorageSchema = z.object({
  storageId: zid('_storage'),
});

const WelcomeScreenImageExternalSchema = z.object({
  url: z.string().url(),
});

const WelcomeScreenImageSchema = z.union([
  WelcomeScreenImageStorageSchema,
  WelcomeScreenImageExternalSchema,
]);

export const WelcomeScreenBaseSchema = z.object({
  enabled: z.boolean(),
  title: z.string().max(160),
  subtitle: z.string().max(400).optional(),
  ctaLabel: z.string().max(80),
  image: WelcomeScreenImageSchema.nullable().optional(),
  layout: z.enum(['simple', 'split-image', 'split-color']).optional().default('simple'),
});

export const WelcomeScreenDraftSchema = WelcomeScreenBaseSchema.partial();

export const WelcomeScreenReleaseSchema = WelcomeScreenBaseSchema;

export const DEFAULT_WELCOME_SCREEN: z.infer<typeof WelcomeScreenBaseSchema> =
  createDefaultWelcomeScreen();

// ----------------------------------------------------------------------------
// Lead scoring
// ----------------------------------------------------------------------------

const LeadScoringSmartBaseSchema = z.object({
  mode: z.literal('smart'),
});

const LeadScoringCustomBaseSchema = z.object({
  mode: z.literal('custom'),
  prompt: z.string(),
});

const LeadScoringDraftSchema = z.discriminatedUnion('mode', [
  LeadScoringSmartBaseSchema,
  LeadScoringCustomBaseSchema,
]);

const LeadScoringReleaseSchema = z.discriminatedUnion('mode', [
  LeadScoringSmartBaseSchema,
  LeadScoringCustomBaseSchema.extend({
    prompt: z
      .string()
      .min(10, { message: 'When using custom mode, prompt must be at least 10 characters' })
      .refine(value => /\S/.test(value), {
        message: 'When using custom mode, prompt must contain non-whitespace characters',
      }),
  }),
]);

export type LeadScoringConfig = z.infer<typeof LeadScoringReleaseSchema>;

// ----------------------------------------------------------------------------
// Exit intent teaser
// ----------------------------------------------------------------------------

const ExitIntentTeaserBaseSchema = z.object({
  layout: z.enum(['text-only', 'split']),
  heading: z.string().max(160),
  body: z.string().max(500),
  ctaText: z.string().max(80),
  imageStorageId: zid('_storage').optional(),
  modalWidth: z.number().min(200).optional(),
  modalWidthUnit: z.enum(['px', 'vw']).optional(),
  delaySeconds: z.number().min(0).optional(),
  cooldownDays: z.number().min(0).optional(),
  showOnMobile: z.boolean().optional(),
});

const ExitIntentTeaserDraftSchema = ExitIntentTeaserBaseSchema.omit({ layout: true })
  .partial()
  .extend({ layout: z.enum(['text-only', 'split']) });

const ExitIntentTeaserReleaseSchema = ExitIntentTeaserBaseSchema;

// ----------------------------------------------------------------------------
// Complete config schema
// ----------------------------------------------------------------------------

export const BaseConfigSchema = z.object({
  welcome: WelcomeScreenReleaseSchema,
  /** @deprecated Assistant logo is no longer used. Kept for backward compatibility. */
  assistantLogo: AssistantLogoReleaseSchema.optional(),
  businessLogo: BusinessLogoReleaseSchema,
  socialPreview: SocialPreviewSchema.optional(),
  showProgress: z.boolean(),
  displayAeryLogo: z.boolean(),
  theme: QuizThemeSchema,
  leads: z.object({
    scoring: LeadScoringReleaseSchema,
  }),
  exitIntentTeaser: ExitIntentTeaserReleaseSchema.optional(),
});

export const DraftConfigSchema = BaseConfigSchema.partial().extend({
  theme: QuizThemeSchema,
  /** @deprecated Assistant logo is no longer used. Kept for backward compatibility. */
  assistantLogo: AssistantLogoDraftSchema.optional(),
  businessLogo: BusinessLogoDraftSchema.optional().default({
    enabled: false,
    placement: 'top-left',
  }),
  socialPreview: SocialPreviewSchema.optional().default({}),
  welcome: WelcomeScreenDraftSchema.optional(),
  leads: z
    .object({
      scoring: LeadScoringDraftSchema,
    })
    .optional()
    .default({ scoring: { mode: 'smart' } }),
  exitIntentTeaser: ExitIntentTeaserDraftSchema.optional(),
});

export const ReleaseConfigSchema = BaseConfigSchema;

// Type exports for Config and related schemas
/** @deprecated Assistant logo is no longer used in the quiz UI. */
export type AssistantLogoDraft = z.infer<typeof AssistantLogoDraftSchema>;
/** @deprecated Assistant logo is no longer used in the quiz UI. */
export type AssistantLogo = z.infer<typeof AssistantLogoReleaseSchema>;
/** @deprecated Assistant logo is no longer used in the quiz UI. */
export type AssistantLogoType = AssistantLogo['type'];
export type BusinessLogoDraft = z.infer<typeof BusinessLogoDraftSchema>;
export type BusinessLogo = z.infer<typeof BusinessLogoReleaseSchema>;
export type BusinessLogoPlacement = BusinessLogo['placement'];
export type SocialPreviewConfig = z.infer<typeof SocialPreviewSchema>;
export type WelcomeScreenConfig = z.infer<typeof WelcomeScreenReleaseSchema>;
export type WelcomeScreenImage = z.infer<typeof WelcomeScreenImageSchema>;
export type ExitIntentTeaserDraft = z.infer<typeof ExitIntentTeaserDraftSchema>;

// ============================================================================
// QUIZ PAYLOADS - Draft and Release
// ============================================================================

/**
 * Draft: Working copy while authoring
 * - Allows partial config (C is partial , results optional)
 * - Looser validation for work-in-progress
 */
export const QuizDraftPayloadSchema = z.object({
  Q: z.array(QuestionDraftSchema),
  C: DraftConfigSchema,
  results: ResultsDraftSchema,
});
export type QuizDraftPayload = z.infer<typeof QuizDraftPayloadSchema>;

/**
 * Release: Immutable snapshot used at runtime
 * - Enforces all publish-time invariants
 * - Must have at least one question
 * - Config and results must be complete
 */
export const QuizReleasePayloadSchema = z
  .object({
    Q: z.array(QuestionReleaseSchema).min(1),
    C: ReleaseConfigSchema,
    results: ResultsReleaseSchema,
  })
  .superRefine((val: { Q: Array<unknown> }, ctx: z.RefinementCtx) => {
    refineQuestions(val, ctx);
  });
export type QuizReleasePayload = z.infer<typeof QuizReleasePayloadSchema>;

// ============================================================================
// LLM GENERATION - Simplified schemas for LLM quiz generation
// ============================================================================
// These schemas are intentionally simpler than DraftSchemas to improve LLM accuracy.
// They intentionally break our codebase's rule of keeping things DRY, to improve inference.
// Key differences:
// - No `id` fields (IDs are assigned post-generation)
// - No refinements or complex validators
// - Simpler validation objects (just the data, no constraints)
// - All required fields are explicit and straightforward
//
// After generation, use the conversion utility in backend/convex/quizzes/llm-to-draft.ts
// to transform these into proper QuestionDraft objects.

// ----------------------------------------------------------------------------
// LLM Question option (no IDs)
// ----------------------------------------------------------------------------

const LLMQuestionOptionSchema = z.object({
  label: z.string().describe('The text label for this option'),
});

// ----------------------------------------------------------------------------
// LLM validation schemas (simple objects, no refinements)
// ----------------------------------------------------------------------------

const LLMMultiValidationSchema = z
  .object({
    minSelections: z.number().int().min(0).optional().describe('Minimum number of selections'),
    maxSelections: z.number().int().min(0).optional().describe('Maximum number of selections'),
  })
  .optional()
  .describe('Validation rules for multi-select questions');

const LLMLikertValidationSchema = z
  .object({
    min: z.number().int().optional().describe('Minimum value on the scale'),
    max: z.number().int().optional().describe('Maximum value on the scale'),
  })
  .optional()
  .describe('Number scale configuration (e.g., 1-5, 1-10)');

const LLMTextValidationSchema = z
  .object({
    minLength: z.number().int().min(0).optional().describe('Minimum text length'),
    maxLength: z.number().int().min(0).optional().describe('Maximum text length'),
    pattern: z.string().optional().describe('Regex pattern for validation'),
  })
  .optional()
  .describe('Validation rules for text input');

const LLMNumberValidationSchema = z
  .object({
    minValue: z.number().optional().describe('Minimum allowed value'),
    maxValue: z.number().optional().describe('Maximum allowed value'),
    integer: z.boolean().optional().describe('Whether only integers are allowed'),
  })
  .optional()
  .describe('Validation rules for number input');

// ----------------------------------------------------------------------------
// LLM question schemas (one for each type)
// ----------------------------------------------------------------------------
const LLMSingleQuestionSchema = z.object({
  type: z.literal('single').describe('Multiple-choice question (select one option)'),
  prompt: z.string().min(1).describe('The actual question text shown to the user. Required.'),
  hintText: z
    .string()
    .optional()
    .describe('Optional helper text shown below the question in small text'),
  required: z
    .boolean()
    .describe(
      'Whether the user must answer this question. Default to true. Only make optional when you have a good reason.'
    ),
  options: z
    .array(LLMQuestionOptionSchema)
    .describe(
      'Array of answer choices. Use 2-4 options in almost all cases. Only use 5+ options when genuinely necessary.'
    ),
  allowCustomInput: z
    .boolean()
    .optional()
    .describe(
      'Whether to allow a user to type in their own answer instead of choosing one of the provided options. Set to true instead of adding an "Other" option, as this accurately captures what the user means. Defaults to false.'
    ),
});

const LLMMultiQuestionSchema = z.object({
  type: z.literal('multi').describe('Multi-choice question (select multiple options)'),
  prompt: z.string().min(1).describe('The actual question text shown to the user. Required.'),
  hintText: z
    .string()
    .optional()
    .describe('Optional helper text shown below the question in small text'),
  required: z
    .boolean()
    .describe(
      'Whether the user must answer this question. Default to true. Only make optional when you have a good reason.'
    ),
  options: z
    .array(LLMQuestionOptionSchema)
    .describe(
      'Array of answer choices. Use 2-4 options in almost all cases. Only use 5+ options when genuinely necessary.'
    ),
  allowCustomInput: z
    .boolean()
    .optional()
    .describe(
      'Whether to allow users to type their own answer. Set to true instead of adding an "Other" option, as this accurately captures what the user means.'
    ),
  validation: LLMMultiValidationSchema,
});

const LLMLikertQuestionSchema = z.object({
  type: z.literal('likert').describe('Number scale question (e.g., 1-5, 1-10)'),
  prompt: z.string().min(1).describe('The actual question text shown to the user. Required.'),
  hintText: z
    .string()
    .optional()
    .describe('Optional helper text shown below the question in small text'),
  required: z
    .boolean()
    .describe(
      'Whether the user must answer this question. Default to true. Only make optional when you have a good reason.'
    ),
  leftLabel: z
    .string()
    .optional()
    .describe('Label for the left end of the scale (e.g., "Strongly Disagree")'),
  rightLabel: z
    .string()
    .optional()
    .describe('Label for the right end of the scale (e.g., "Strongly Agree")'),
  validation: LLMLikertValidationSchema,
});

const LLMTextQuestionSchema = z.object({
  type: z.literal('text').describe('Free-form text input question'),
  prompt: z.string().min(1).describe('The actual question text shown to the user. Required.'),
  hintText: z
    .string()
    .optional()
    .describe('Optional helper text shown below the question in small text'),
  required: z
    .boolean()
    .describe(
      'Whether the user must answer this question. Default to true. Only make optional when you have a good reason.'
    ),
  placeholder: z.string().optional().describe('Placeholder text shown in the input field'),
  validation: LLMTextValidationSchema,
});

const LLMNumberQuestionSchema = z.object({
  type: z.literal('number').describe('Numeric input question'),
  prompt: z.string().min(1).describe('The actual question text shown to the user. Required.'),
  hintText: z
    .string()
    .optional()
    .describe('Optional helper text shown below the question in small text'),
  required: z
    .boolean()
    .describe(
      'Whether the user must answer this question. Default to true. Only make optional when you have a good reason.'
    ),
  placeholder: z.string().optional().describe('Placeholder text shown in the input field'),
  validation: LLMNumberValidationSchema,
});

// ----------------------------------------------------------------------------
// Unified LLM question schema
// ----------------------------------------------------------------------------

export const LLMQuestionSchema = z.union([
  LLMSingleQuestionSchema,
  LLMMultiQuestionSchema,
  LLMLikertQuestionSchema,
  LLMTextQuestionSchema,
  LLMNumberQuestionSchema,
]);

export type LLMQuestion = z.infer<typeof LLMQuestionSchema>;

// ============================================================================
// SUBMISSIONS & RESULTS - Runtime data
// ============================================================================

export const SubmissionResultBaseSchema = z.object({
  renderedMarkdown: z.string(),
  cacheHit: z.boolean().optional(),
});

export const GeneratedSubmissionResultSchema = SubmissionResultBaseSchema.extend({
  genModel: z.string().optional(),
  genLatencyMs: z.number().optional(),
  promptHash: z.string().optional(),
  tokenUsage: z.object({ inputTokens: z.number(), outputTokens: z.number() }).optional(),
}).strict();

export const SubmissionResultSchema = GeneratedSubmissionResultSchema;
export type SubmissionResult = z.infer<typeof SubmissionResultSchema>;

// ============================================================================
// RE-EXPORTS
// ============================================================================

// Constants, defaults, and helpers
export {
  HEX_COLOR_REGEX,
  RESULT_PROMPT_MAX_LENGTH,
  SPACE_MAX,
  SPACE_MIN,
} from './constants';
export {
  DEFAULT_ASSISTANT_LOGO,
  DEFAULT_LEAD_SCORING,
  DEFAULT_QUIZ_THEME,
  DEFAULT_RESULTS_MODE,
  DEFAULT_RESULTS_MODEL,
  DEFAULT_SOCIAL_PREVIEW_IMAGE_PATH,
} from './defaults';
export {
  createDefaultConfig,
  createDefaultQuizDraft,
  createDefaultResultsDraft,
  createDefaultWelcomeScreen,
} from './helpers';
// Q&A render helpers
export {
  renderHumanReadableAnswer,
  renderHumanReadableQuestion,
  renderQuestionForRAG,
} from './qa-render';
// Answer types and schemas
export type { Answer, MultiAnswer } from './questions';
// Question schemas and types (re-exported from questions.ts)
export {
  AnswerSchema,
  type ImageVariant,
  LikertQuestionDraftSchema,
  LikertQuestionReleaseSchema,
  MultiQuestionDraftSchema,
  MultiQuestionReleaseSchema,
  NumberInputSchema,
  NumberQuestionDraftSchema,
  NumberQuestionReleaseSchema,
  type QuestionDraft,
  QuestionDraftSchema,
  type QuestionOption,
  QuestionOptionDraftSchema,
  QuestionOptionReleaseSchema,
  type QuestionRelease,
  QuestionReleaseSchema,
  SingleQuestionDraftSchema,
  SingleQuestionReleaseSchema,
  type TextFormat,
  TextFormatSchema,
  TextQuestionDraftSchema,
  TextQuestionReleaseSchema,
} from './questions';
// Email validation utilities
export {
  extractEmailDomain,
  isFreeEmailDomain,
  isValidEmailFormat,
  validateWorkEmail,
  type WorkEmailValidationResult,
} from './validators/email-validation';
// Answer validation functions
export { isQuestionSkippable, validateAnswerForQuestion } from './validators/validate-answer';
export { validateDraftAsRelease } from './validators/validate-draft-as-release';
// Validators
export { validateReleasePayload } from './validators/validate-release-payload';
export { validateSubmissionResult } from './validators/validate-submission-result';
