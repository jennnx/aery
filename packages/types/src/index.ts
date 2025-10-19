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
import { RESULT_PROMPT_MAX_LENGTH, SPACE_MAX, SPACE_MIN } from './constants';
import { createDefaultWelcomeScreen, createUserTemplateSchema, hex } from './helpers';
import {
  type ImageVariant,
  LikertQuestionDraftSchema,
  LikertQuestionReleaseSchema,
  MultiQuestionDraftSchema,
  MultiQuestionReleaseSchema,
  NumberQuestionDraftSchema,
  NumberQuestionReleaseSchema,
  type QuestionDraft,
  QuestionDraftSchema,
  QuestionOptionDraftSchema,
  QuestionOptionReleaseSchema,
  type QuestionRelease,
  QuestionReleaseSchema,
  SingleQuestionDraftSchema,
  SingleQuestionReleaseSchema,
  TextQuestionDraftSchema,
  TextQuestionReleaseSchema,
} from './questions';
import { refineQuestions } from './validators/release/refine-questions';

// ============================================================================
// SHARED VALIDATORS
// ============================================================================

const allowedPromptTokensBase = ['answers', 'businessProfile', 'goal', 'result'] as const;

export const UserTemplateSchema = createUserTemplateSchema(allowedPromptTokensBase);

// ============================================================================
// RESULTS (R) - Generated personalized quiz results
// ============================================================================

const ResultsBaseSchema = z.object({
  prompt: z.string().max(RESULT_PROMPT_MAX_LENGTH),
});

export const ResultsDraftSchema = ResultsBaseSchema.partial();
export type ResultsDraft = z.infer<typeof ResultsDraftSchema>;

export const ResultsReleaseSchema = ResultsBaseSchema.extend({
  prompt: z
    .string()
    .min(1, { message: 'results.prompt is required' })
    .max(RESULT_PROMPT_MAX_LENGTH)
    .refine(value => /\S/.test(value), {
      message: 'results.prompt must contain at least one non-whitespace character',
    }),
});

export type ResultsRelease = z.infer<typeof ResultsReleaseSchema>;

// ============================================================================
// CONFIG (C) - Quiz presentation and settings
// ============================================================================

// ----------------------------------------------------------------------------
// Branding and visual theme
// ----------------------------------------------------------------------------

const AssistantLogoSparkleBaseSchema = z.object({
  type: z.literal('sparkle'),
});

const AssistantLogoInitialsBaseSchema = z.object({
  type: z.literal('initials'),
  initials: z.string().min(1).max(2).default('AE'),
});

const AssistantLogoImageBaseSchema = z.object({
  type: z.literal('image'),
  imageStorageId: zid('_storage').optional(),
});

const AssistantLogoNoneBaseSchema = z.object({
  type: z.literal('none'),
});

export const AssistantLogoDraftSchema = z.discriminatedUnion('type', [
  AssistantLogoSparkleBaseSchema,
  AssistantLogoInitialsBaseSchema,
  AssistantLogoImageBaseSchema,
  AssistantLogoNoneBaseSchema,
]);

export const AssistantLogoReleaseSchema = z.discriminatedUnion('type', [
  AssistantLogoSparkleBaseSchema,
  AssistantLogoInitialsBaseSchema,
  AssistantLogoImageBaseSchema.extend({ imageStorageId: zid('_storage') }),
  AssistantLogoNoneBaseSchema,
]);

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
  objectFit: z.enum(['cover', 'contain']),
});

const WelcomeScreenImageExternalSchema = z.object({
  url: z.string().url(),
  objectFit: z.enum(['cover', 'contain']),
});

const WelcomeScreenImageSchema = z.union([
  WelcomeScreenImageStorageSchema,
  WelcomeScreenImageExternalSchema,
]);

export const WelcomeScreenBaseSchema = z.object({
  enabled: z.boolean(),
  layout: z
    .enum(['full', 'split'])
    .describe(
      'Layout of the welcome screen. Prefer `full` by default, and use `split` in order to embed an image.'
    ),
  title: z.string().max(160),
  subtitle: z.string().max(400).optional(),
  ctaLabel: z.string().max(80),
  image: WelcomeScreenImageSchema.nullable().optional(),
});

export const WelcomeScreenDraftSchema = WelcomeScreenBaseSchema.partial();

export const WelcomeScreenReleaseSchema = WelcomeScreenBaseSchema;

export const DEFAULT_WELCOME_SCREEN: z.infer<typeof WelcomeScreenBaseSchema> =
  createDefaultWelcomeScreen();
// ----------------------------------------------------------------------------
// Complete config schema
// ----------------------------------------------------------------------------

export const BaseConfigSchema = z.object({
  welcome: WelcomeScreenReleaseSchema,
  assistantLogo: AssistantLogoReleaseSchema,
  showProgress: z.boolean(),
  displayAeryLogo: z.boolean(),
  theme: QuizThemeSchema,
});

export const DraftConfigSchema = BaseConfigSchema.partial().extend({
  theme: QuizThemeSchema,
  assistantLogo: AssistantLogoDraftSchema.optional().default({ type: 'sparkle' }),
  welcome: WelcomeScreenDraftSchema.optional(),
});

export const ReleaseConfigSchema = BaseConfigSchema;

// Type exports for Config and related schemas
export type AssistantLogoDraft = z.infer<typeof AssistantLogoDraftSchema>;
export type AssistantLogo = z.infer<typeof AssistantLogoReleaseSchema>;
export type AssistantLogoType = AssistantLogo['type'];
export type WelcomeScreenConfig = z.infer<typeof WelcomeScreenReleaseSchema>;
export type WelcomeScreenImage = z.infer<typeof WelcomeScreenImageSchema>;
export type WelcomeScreenImageFit = WelcomeScreenImage['objectFit'];
export type WelcomeScreenLayout = WelcomeScreenConfig['layout'];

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
  DEFAULT_QUIZ_THEME,
  DEFAULT_RESULTS_PROMPT,
  DEFAULT_WELCOME_IMAGE_FIT,
} from './defaults';
export {
  createDefaultQuizDraft,
  createDefaultResultsDraft,
  createDefaultWelcomeScreen,
} from './helpers';

// Answer types and schemas
export type { Answer, MultiAnswer } from './questions';
export { NumberInputSchema } from './questions';

// Answer validation functions
export { isQuestionSkippable, validateAnswerForQuestion } from './validators/validate-answer';
export { validateDraftAsRelease } from './validators/validate-draft-as-release';
// Validators
export { validateReleasePayload } from './validators/validate-release-payload';
export { validateSubmissionResult } from './validators/validate-submission-result';

// Question schemas and types (re-exported from questions.ts)
export {
  QuestionDraftSchema,
  QuestionReleaseSchema,
  type QuestionDraft,
  type QuestionRelease,
  type ImageVariant,
  QuestionOptionDraftSchema,
  QuestionOptionReleaseSchema,
  SingleQuestionDraftSchema,
  SingleQuestionReleaseSchema,
  MultiQuestionDraftSchema,
  MultiQuestionReleaseSchema,
  LikertQuestionDraftSchema,
  LikertQuestionReleaseSchema,
  TextQuestionDraftSchema,
  TextQuestionReleaseSchema,
  NumberQuestionDraftSchema,
  NumberQuestionReleaseSchema,
};
