/**
 * Aery Quiz Types (v0)
 *
 * For concepts and the full data model, see docs/quiz-data-model.md.
 *
 * Quick glossary:
 * - Q (Questions): ordered list of question objects the respondent answers
 * - R (Results): prompt and knobs that shape the generated result
 * - C (Config): presentation settings (brand color, welcome, lead collection, etc.)
 */

import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { CustomFieldSchema } from './shared';
import { refineQuestions } from './validators/release/refine-questions';

// Shared validators
export const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
export const hex = (label: string) =>
  z.string().regex(HEX_COLOR_REGEX, `${label} must be a hex color`);

const allowedPromptTokensBase = ['answers', 'businessProfile', 'goal', 'result'] as const;

const createUserTemplateSchema = (allowed: ReadonlyArray<string>) =>
  z
    .string()
    .max(4000)
    .refine((s: string) => {
      const matches = [...s.matchAll(/\{([^}]+)\}/g)].map(m => m[1] ?? '');
      return matches.every(m => (allowed as ReadonlyArray<string>).includes(m));
    }, 'Unsupported placeholder detected in userTemplate');

export const UserTemplateSchema = createUserTemplateSchema(allowedPromptTokensBase);

export const RESULT_PROMPT_MAX_LENGTH = 4000;

export const ResultLengthSchema = z.enum(['short', 'medium', 'long']);
export type ResultLength = z.infer<typeof ResultLengthSchema>;

export const ResultToneSchema = z.enum(['professional', 'friendly', 'bold', 'playful']);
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
      message: 'results.prompt must contain at least one non-whitespace character when provided',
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
      message: 'results.prompt must contain at least one non-whitespace character',
    }),
  knobs: ResultsKnobsSchema,
});
export type ResultsConfig = z.infer<typeof ResultsSchema>;

export const createDefaultResultsDraft = (): ResultsDraft => ({
  prompt: DEFAULT_RESULTS_PROMPT,
  knobs: { ...DEFAULT_RESULTS_KNOBS },
});

// Questions
// Image variant schema - stores processed WebP variants
const ImageVariantSchema = z.object({
  storageId: zid('_storage'), // Original uploaded file
  role: z.enum(['single', 'grid']), // Context of the image
  slotIndex: z.number().int().min(0).max(3).optional(), // For grid: which slot (0-3)
  variants: z
    .object({
      medium: z.string(), // URL to medium-sized WebP
      large: z.string(), // URL to large-sized WebP
    })
    .optional(), // Optional until server-side processing completes
});

const QuestionImagesSchema = z.array(ImageVariantSchema).superRefine((value, ctx) => {
  if (value.length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'images array cannot be empty',
    });
    return;
  }

  const firstRole = value[0]?.role;

  // Cannot mix single and grid images
  if (value.some(img => img.role !== firstRole)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'cannot mix single and grid images',
    });
  }

  // Single images: must have exactly 1 item
  if (firstRole === 'single' && value.length !== 1) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'single images must have exactly 1 item',
    });
  }

  // Grid images: can have 1-4 items, each must have a slotIndex
  if (firstRole === 'grid') {
    if (value.length > 4) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'grid images cannot exceed 4 items',
      });
    }

    // All grid images must have a slotIndex
    value.forEach((img, idx) => {
      if (img.slotIndex === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [idx, 'slotIndex'],
          message: 'grid images must have a slotIndex',
        });
      }
    });
  }
});

const QuestionBaseSchema = z.object({
  id: z.string(),
  type: z.enum(['single', 'multi', 'likert', 'text', 'number']),
  prompt: z.string(),
  hintText: z.string().optional(),
  required: z.boolean(),
  images: QuestionImagesSchema.optional(),
});

// Extracted for reuse in operation schemas
const QuestionOptionSchema = z.object({
  id: z.string(),
  label: z
    .string()
    .min(1)
    .refine(s => /\S/.test(s), {
      message: 'label must contain at least one non-whitespace character',
    }),
});

const SingleQuestionValidationSchema = z.object({}).optional();

const MultiQuestionValidationSchema = z.object({
  minSelections: z.number().min(0).optional(),
  maxSelections: z.number().min(0).optional(),
});

const LikertQuestionValidationSchema = z
  .object({
    min: z.number().int().optional(),
    max: z.number().int().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.min !== undefined && !(v.min >= 1)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['min'],
        message: 'Likert min must be >= 1',
      });
    }
    if (v.max !== undefined && !(v.max >= 1)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['max'],
        message: 'Likert max must be >= 1',
      });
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
  });

const TextQuestionValidationSchema = z
  .object({
    minLength: z.number().int().min(0).optional(),
    maxLength: z.number().int().min(0).optional(),
    pattern: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.minLength !== undefined && v.maxLength !== undefined && v.maxLength < v.minLength) {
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
  });

const NumberQuestionValidationSchema = z
  .object({
    minValue: z.number().optional(),
    maxValue: z.number().optional(),
    integer: z.boolean().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.minValue !== undefined && v.maxValue !== undefined && v.maxValue < v.minValue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxValue'],
        message: 'validation.maxValue must be >= validation.minValue',
      });
    }
  });

const SingleQuestionSchema = QuestionBaseSchema.extend({
  type: z.literal('single'),
  // Accept an empty validation object for drafts
  validation: SingleQuestionValidationSchema,
  allowCustomInput: z.boolean().default(false),
  options: z.array(QuestionOptionSchema).min(1),
});

const MultiQuestionSchema = QuestionBaseSchema.extend({
  type: z.literal('multi'),
  // Allow empty or partial validation; defaults applied at runtime
  validation: MultiQuestionValidationSchema.default({}),
  allowCustomInput: z.boolean().default(false),
  options: z.array(QuestionOptionSchema).min(1),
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
  validation: LikertQuestionValidationSchema.default({}),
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
  validation: TextQuestionValidationSchema.default({}),
  placeholder: z.string().optional(),
});

// Number question
const NumberQuestionSchema = QuestionBaseSchema.extend({
  type: z.literal('number'),
  allowCustomInput: z.literal(true).default(true),
  validation: NumberQuestionValidationSchema.default({}),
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
export type ImageVariant = z.infer<typeof ImageVariantSchema>;

// Config (C)
export const LeadSchema = z
  .object({
    // Built-in selectable fields
    fields: z.array(z.enum(['email', 'firstName', 'lastName', 'fullName', 'phone', 'address'])),
    // Optional custom fields supplied by authors
    customFields: z.array(CustomFieldSchema).optional(),
    marketingConsent: z.object({ label: z.string(), required: z.boolean() }).optional(),
    privacyLink: z.string().url().optional(),
  })
  .refine(
    (lead: {
      fields: Array<'email' | 'firstName' | 'lastName' | 'fullName' | 'phone' | 'address'>;
      customFields?: Array<unknown>;
    }) => lead.fields.length > 0 || (lead.customFields?.length ?? 0) > 0,
    {
      message: 'lead must include at least one built-in field or custom field',
    }
  );

export const LoadingSchema = z.object({ aiCopy: z.string() });

export const LeadScoringSchema = z.object({
  enabled: z.boolean(),
  scale: z.object({ min: z.number().int(), max: z.number().int() }).refine(v => v.max > v.min, {
    message: 'leadScoring.scale.max must be greater than scale.min',
  }),
  prompt: z.object({
    system: z.string().max(4000),
    userTemplate: createUserTemplateSchema([...allowedPromptTokensBase, 'min', 'max']),
  }),
  model: z.string(),
});

export const SPACE_MIN = 0.7;
export const SPACE_MAX = 1.5;

// Assistant logo configuration
export const AssistantLogoTypeSchema = z.enum(['sparkle', 'initials', 'image', 'none']);
export type AssistantLogoType = z.infer<typeof AssistantLogoTypeSchema>;

export const AssistantLogoSchema = z.object({
  type: AssistantLogoTypeSchema.default('sparkle'),
  initials: z.string().max(2).optional(),
  imageStorageId: zid('_storage').optional(),
});
export type AssistantLogo = z.infer<typeof AssistantLogoSchema>;

export const DEFAULT_ASSISTANT_LOGO: AssistantLogo = {
  type: 'sparkle',
};

// Quiz visual theme
export const QuizThemeSchema = z.object({
  primaryColor: hex('primaryColor'),
  primaryForegroundColor: hex('primaryForegroundColor').optional(),
  textColor: hex('textColor'),
  backgroundColor: hex('backgroundColor'),
  fontFamily: z.string().min(1).max(200),
  fontScale: z.union([z.enum(['sm', 'md', 'lg', 'xl']), z.number().min(0.8).max(1.3)]),
  spaceScale: z.array(z.number().min(0.7).max(1.5)).default([0.9]),
  radius: z.union([z.enum(['sm', 'md', 'lg']), z.number().min(0).max(64)]),
});
export type QuizTheme = z.infer<typeof QuizThemeSchema>;

export const DEFAULT_QUIZ_THEME: QuizTheme = {
  primaryColor: '#4F46E5',
  primaryForegroundColor: '#FFFFFF',
  textColor: '#111827',
  backgroundColor: '#FFFFFF',
  fontFamily:
    'Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"',
  fontScale: 'md',
  spaceScale: [0.9],
  radius: 'md',
} as const;

export const WelcomeScreenImageFitSchema = z.enum(['cover', 'contain']);
export type WelcomeScreenImageFit = z.infer<typeof WelcomeScreenImageFitSchema>;

export const WelcomeScreenLayoutSchema = z.enum(['full', 'split']);
export type WelcomeScreenLayout = z.infer<typeof WelcomeScreenLayoutSchema>;

export const WelcomeScreenImageSchema = z.object({
  storageId: zid('_storage'),
  objectFit: WelcomeScreenImageFitSchema.default('cover'),
});
export type WelcomeScreenImage = z.infer<typeof WelcomeScreenImageSchema>;

export const DEFAULT_WELCOME_IMAGE_FIT: WelcomeScreenImageFit = 'cover';

export const WelcomeScreenSchema = z
  .object({
    enabled: z.boolean(),
    layout: WelcomeScreenLayoutSchema,
    title: z.string().min(1).max(160),
    subtitle: z.string().max(400).optional(),
    ctaLabel: z.string().min(1).max(80),
    image: WelcomeScreenImageSchema.nullable().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.layout === 'full' && value.image) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['image'],
        message: 'image is not supported for full layout',
      });
    }
  });
export type WelcomeScreenConfig = z.infer<typeof WelcomeScreenSchema>;

export const createDefaultWelcomeScreen = (): WelcomeScreenConfig => ({
  enabled: false,
  layout: 'full',
  title: 'Ready to get started?',
  subtitle: 'Take a quick quiz so we can personalize your recommendations.',
  ctaLabel: "Let's begin",
  image: null,
});

export const DEFAULT_WELCOME_SCREEN: WelcomeScreenConfig = createDefaultWelcomeScreen();

export const ConfigSchema = z.object({
  brandColor: hex('brandColor').optional(),
  welcome: WelcomeScreenSchema.default({
    ...DEFAULT_WELCOME_SCREEN,
  }),
  lead: LeadSchema.optional(),
  loading: LoadingSchema.optional(),
  leadScoring: LeadScoringSchema.optional(),
  assistantLogo: AssistantLogoSchema.optional(),
  // Controls whether the runtime surfaces display a subtle progress indicator
  showProgress: z.boolean().default(true),
  // Controls whether we render the Aery watermark/logo attribution
  displayAeryLogo: z.boolean().default(true),
  theme: QuizThemeSchema,
});

export const SourceSchema = z.object({
  url: z.string().url(),
  why: z.string(),
  title: z.string().optional(),
  snippet: z.string().optional(),
});
export type Source = z.infer<typeof SourceSchema>;

// Draft/Release payloads
// Q — Question set (ordered). See `QuestionSchema` for shape.
// C — Configuration for presentation (branding, welcome copy, lead collection, optional lead scoring).
//
// Draft vs Release:
// - Draft: working copy while authoring; allows partial config (C is partial, results optional) and looser invariants.
// - Release: immutable snapshot used at runtime; enforces publish-time invariants.
export const QuizDraftPayloadSchema = z.object({
  Q: z.array(QuestionSchema),
  C: ConfigSchema.partial().extend({ theme: QuizThemeSchema }),
  sources: z.array(SourceSchema).optional(),
  results: ResultsDraftSchema.optional(),
});

export type QuizDraftPayload = z.infer<typeof QuizDraftPayloadSchema>;

/**
 * Create a minimal QuizDraftPayload with default values.
 * Useful for tests and initialization of new quizzes.
 */
export const createDefaultQuizDraft = (): QuizDraftPayload => ({
  Q: [],
  C: {
    theme: DEFAULT_QUIZ_THEME,
  },
  results: createDefaultResultsDraft(),
});

export const QuizReleasePayloadSchema = z
  .object({
    // Q — ordered questions; must be non-empty for a Release
    Q: z.array(QuestionSchema).min(1),
    C: ConfigSchema,
    sources: z.array(SourceSchema).optional(),
    results: ResultsSchema,
  })
  .superRefine((val: { Q: Array<unknown> }, ctx: z.RefinementCtx) => {
    refineQuestions(val, ctx);
  });

export type QuizReleasePayload = z.infer<typeof QuizReleasePayloadSchema>;

// Submissions & results (runtime)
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

// Quiz Editor Write Tool Schemas
// These schemas define the structure for AI-driven quiz editing operations

/**
 * Partial question schemas for updates
 * These are used for discriminated validation based on existing or new question type
 */
export const SingleQuestionPartialSchema = z.object({
  type: z.literal('single').optional(),
  prompt: z.string().optional(),
  hintText: z.string().optional(),
  required: z.boolean().optional(),
  images: QuestionImagesSchema.optional(),
  validation: SingleQuestionValidationSchema.optional(),
  allowCustomInput: z.boolean().optional(),
  options: z.array(QuestionOptionSchema).optional(),
});

export const MultiQuestionPartialSchema = z.object({
  type: z.literal('multi').optional(),
  prompt: z.string().optional(),
  hintText: z.string().optional(),
  required: z.boolean().optional(),
  images: QuestionImagesSchema.optional(),
  validation: MultiQuestionValidationSchema.optional(),
  allowCustomInput: z.boolean().optional(),
  options: z.array(QuestionOptionSchema).optional(),
});

export const LikertQuestionPartialSchema = z.object({
  type: z.literal('likert').optional(),
  prompt: z.string().optional(),
  hintText: z.string().optional(),
  required: z.boolean().optional(),
  images: QuestionImagesSchema.optional(),
  validation: LikertQuestionValidationSchema.optional(),
  allowCustomInput: z.boolean().optional(),
  leftLabel: z.string().optional(),
  rightLabel: z.string().optional(),
});

export const TextQuestionPartialSchema = z.object({
  type: z.literal('text').optional(),
  prompt: z.string().optional(),
  hintText: z.string().optional(),
  required: z.boolean().optional(),
  images: QuestionImagesSchema.optional(),
  validation: TextQuestionValidationSchema.optional(),
  allowCustomInput: z.literal(true).optional(),
  placeholder: z.string().optional(),
});

export const NumberQuestionPartialSchema = z.object({
  type: z.literal('number').optional(),
  prompt: z.string().optional(),
  hintText: z.string().optional(),
  required: z.boolean().optional(),
  images: QuestionImagesSchema.optional(),
  validation: NumberQuestionValidationSchema.optional(),
  allowCustomInput: z.literal(true).optional(),
  placeholder: z.string().optional(),
});

/**
 * Question update operation: Basic structure validation
 * Discriminated validation happens at runtime based on existing/new question type
 */
export const QuestionUpdateOperationSchema = z.object({
  id: z.string(),
  // Allow any fields for initial validation, discriminated validation happens in handler
  type: z.enum(['single', 'multi', 'likert', 'text', 'number']).optional(),
  prompt: z.string().optional(),
  hintText: z.string().optional(),
  required: z.boolean().optional(),
  images: QuestionImagesSchema.optional(),
  validation: z
    .union([
      SingleQuestionValidationSchema,
      MultiQuestionValidationSchema,
      LikertQuestionValidationSchema,
      TextQuestionValidationSchema,
      NumberQuestionValidationSchema,
    ])
    .optional(),
  options: z.array(QuestionOptionSchema).optional(),
  placeholder: z.string().optional(),
  leftLabel: z.string().optional(),
  rightLabel: z.string().optional(),
  allowCustomInput: z.boolean().optional(),
});

/**
 * Question delete operation: Include question ID + _delete marker
 */
export const QuestionDeleteOperationSchema = z.object({
  id: z.string(),
  _delete: z.literal(true),
});

/**
 * Question reorder operation: Include question ID + _newIndex marker
 * Can be combined with field updates
 */
export const QuestionReorderOperationSchema = QuestionUpdateOperationSchema.extend({
  _newIndex: z.number(),
});

/**
 * Question insert operation: Full question data required
 * Rebuilt from QuestionBaseSchema to avoid ZodEffects .omit() issues
 */
const QuestionInsertBaseSchema = z.object({
  id: z.string(), // Placeholder ID
  _insertAfter: z.union([z.string(), z.literal('start'), z.literal('end')]),
  prompt: z.string(),
  hintText: z.string().optional(),
  required: z.boolean(),
  images: QuestionImagesSchema.optional(),
});

export const QuestionInsertOperationSchema = z.union([
  // Single question insert
  QuestionInsertBaseSchema.extend({
    type: z.literal('single'),
    validation: SingleQuestionValidationSchema,
    allowCustomInput: z.boolean().default(false),
    options: z.array(QuestionOptionSchema).min(1),
  }),
  // Multi question insert
  QuestionInsertBaseSchema.extend({
    type: z.literal('multi'),
    validation: MultiQuestionValidationSchema.default({}),
    allowCustomInput: z.boolean().default(false),
    options: z.array(QuestionOptionSchema).min(1),
  }),
  // Likert question insert
  QuestionInsertBaseSchema.extend({
    type: z.literal('likert'),
    validation: LikertQuestionValidationSchema.default({}),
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
  }),
  // Text question insert
  QuestionInsertBaseSchema.extend({
    type: z.literal('text'),
    allowCustomInput: z.literal(true).default(true),
    validation: TextQuestionValidationSchema.default({}),
    placeholder: z.string().optional(),
  }),
  // Number question insert
  QuestionInsertBaseSchema.extend({
    type: z.literal('number'),
    allowCustomInput: z.literal(true).default(true),
    validation: NumberQuestionValidationSchema.default({}),
    placeholder: z.string().optional(),
  }),
]);

/**
 * Union of all question operation types
 * The system determines the operation type by checking for markers
 */
export const QuestionOperationSchema = z.union([
  QuestionDeleteOperationSchema,
  QuestionReorderOperationSchema,
  QuestionInsertOperationSchema,
  QuestionUpdateOperationSchema,
]);

/**
 * Full proposal schema for proposeQuizEdit write tool
 * At least one of Q, C, or results must be provided
 */
export const QuizEditProposalSchema = z.object({
  Q: z.array(QuestionOperationSchema).optional(),
  C: ConfigSchema.deepPartial().optional(),
  results: ResultsDraftSchema.deepPartial().optional(),
});

/**
 * Arguments for proposeQuizEdit including freshness hashes
 */
export const ProposeQuizEditArgsSchema = z.object({
  chatId: zid('quizEditChats'),
  quizId: zid('quizzes'),
  proposal: QuizEditProposalSchema,
  freshnessHashes: z.object({
    questions: z.string().optional(),
    questionById: z.record(z.string(), z.string()).optional(),
    welcomeScreen: z.string().optional(),
    results: z.string().optional(),
    theme: z.string().optional(),
    leadConfig: z.string().optional(),
    entireQuiz: z.string().optional(),
  }),
});

/**
 * Type for parsed question operations after classification
 */
export type ParsedQuestionOperations = {
  deletes: Array<{ id: string }>;
  updates: Array<{ id: string; fields: Record<string, unknown> }>;
  reorders: Array<{ id: string; newIndex: number; fields?: Record<string, unknown> }>;
  inserts: Array<{
    id: string;
    insertAfter: string | 'start' | 'end';
    question: Record<string, unknown>;
  }>;
};

export * from './onboarding';
export * from './shared';
export type {
  Answer,
  AnswerValidation,
  LikertAnswer,
  MultiAnswer,
  NumberAnswer,
  SingleAnswer,
  TextAnswer,
} from './validators/validate-answer';
export {
  isQuestionSkippable,
  NumberInputSchema,
  validateAnswerForQuestion,
} from './validators/validate-answer';
// Re-exports for validators
export { validateReleasePayload } from './validators/validate-release-payload';
export { validateSubmissionResult } from './validators/validate-submission-result';
