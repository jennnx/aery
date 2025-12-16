import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';

// ============================================================================
// QUESTIONS (Q) - Question types and schemas
// ============================================================================

// ----------------------------------------------------------------------------
// Validation refinement functions
// ----------------------------------------------------------------------------

function refineMultiQuestion(
  q: { options: unknown[]; validation?: { minSelections?: number; maxSelections?: number } },
  ctx: z.RefinementCtx
) {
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
}

function refineLikertQuestion(
  q: { leftLabel?: string; rightLabel?: string },
  ctx: z.RefinementCtx
) {
  if (q.leftLabel !== undefined && !/\S/.test(q.leftLabel)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['leftLabel'],
      message: 'leftLabel must contain at least one non-whitespace character',
    });
  }
  if (q.rightLabel !== undefined && !/\S/.test(q.rightLabel)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['rightLabel'],
      message: 'rightLabel must contain at least one non-whitespace character',
    });
  }
}

// ----------------------------------------------------------------------------
// Image handling
// ----------------------------------------------------------------------------

const ImageVariantSchema = z.object({
  storageId: zid('_storage'), // Original uploaded file
  role: z.enum(['single', 'grid']), // Context of the image
  slotIndex: z.number().int().min(0).max(3).optional(), // For grid: which slot (0-3)
  variants: z
    .object({
      medium: zid('_storage'), // Storage ID for medium-sized WebP
      large: zid('_storage'), // Storage ID for large-sized WebP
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

// ----------------------------------------------------------------------------
// Question common schemas (shared across all question types)
// ----------------------------------------------------------------------------

const QuestionCommonBaseSchema = z.object({
  id: z.string(),
  type: z.enum(['single', 'multi', 'likert', 'text', 'number']),
  prompt: z.string(),
  hintText: z.string().optional(),
  required: z.boolean(),
  images: QuestionImagesSchema.optional(),
});

const QuestionCommonDraftSchema = QuestionCommonBaseSchema.omit({ type: true })
  .partial()
  .extend({
    id: z.string(), // Must stay required (structural)
    type: z.enum(['single', 'multi', 'likert', 'text', 'number']), // Must stay required (discriminator)
    required: z.boolean().default(true),
  });

const QuestionCommonReleaseSchema = QuestionCommonBaseSchema;

// ----------------------------------------------------------------------------
// Question option schemas
// ----------------------------------------------------------------------------

const QuestionOptionBaseSchema = z.object({
  id: z.string(),
  label: z.string(),
});

export const QuestionOptionDraftSchema = QuestionOptionBaseSchema;

export const QuestionOptionReleaseSchema = QuestionOptionBaseSchema.extend({
  label: z
    .string()
    .min(1)
    .refine(s => /\S/.test(s), {
      message: 'label must contain at least one non-whitespace character',
    }),
});

export type QuestionOption = z.infer<typeof QuestionOptionDraftSchema>;

// ----------------------------------------------------------------------------
// Question validation schemas
// ----------------------------------------------------------------------------

const SingleQuestionValidationSchema = z.never();

const MultiQuestionValidationBaseSchema = z.object({
  minSelections: z.number().min(0).optional(),
  maxSelections: z.number().min(0).optional(),
});

const MultiQuestionValidationDraftSchema = MultiQuestionValidationBaseSchema;

const MultiQuestionValidationReleaseSchema = MultiQuestionValidationBaseSchema.superRefine(
  (v, ctx) => {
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
  }
);

const LikertQuestionValidationBaseSchema = z.object({
  min: z.number().int().optional(),
  max: z.number().int().optional(),
});

const LikertQuestionValidationDraftSchema = LikertQuestionValidationBaseSchema;

const LikertQuestionValidationReleaseSchema = LikertQuestionValidationBaseSchema.superRefine(
  (v, ctx) => {
    if (v.min !== undefined && !(v.min >= 1)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['min'],
        message: 'Number Scale min must be >= 1',
      });
    }
    if (v.max !== undefined && !(v.max >= 1)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['max'],
        message: 'Number Scale max must be >= 1',
      });
    }
    if (v.min !== undefined && v.max !== undefined && v.max < v.min) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['max'],
        message: 'Number Scale max must be >= min',
      });
    }
    if (v.min !== undefined && v.max !== undefined && v.max - v.min > 10) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['max'],
        message: 'Number Scale range must be ≤ 11 points',
      });
    }
  }
);

export const TextFormatSchema = z.enum(['freeform', 'workEmail']);
export type TextFormat = z.infer<typeof TextFormatSchema>;

const TextQuestionValidationBaseSchema = z.object({
  format: TextFormatSchema.optional(),
  minLength: z.number().int().min(0).optional(),
  maxLength: z.number().int().min(0).optional(),
  pattern: z.string().optional(),
});

const TextQuestionValidationDraftSchema = TextQuestionValidationBaseSchema;

const TextQuestionValidationReleaseSchema = TextQuestionValidationBaseSchema.superRefine(
  (v, ctx) => {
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
  }
);

const NumberQuestionValidationBaseSchema = z.object({
  minValue: z.number().optional(),
  maxValue: z.number().optional(),
  integer: z.boolean().optional(),
});

const NumberQuestionValidationDraftSchema = NumberQuestionValidationBaseSchema;

const NumberQuestionValidationReleaseSchema = NumberQuestionValidationBaseSchema.superRefine(
  (v, ctx) => {
    if (v.minValue !== undefined && v.maxValue !== undefined && v.maxValue < v.minValue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxValue'],
        message: 'validation.maxValue must be >= validation.minValue',
      });
    }
  }
);

// ----------------------------------------------------------------------------
// Single question schemas
// ----------------------------------------------------------------------------

const SingleQuestionBaseSchema = z.object({
  type: z.literal('single'),
  validation: SingleQuestionValidationSchema.optional(),
  allowCustomInput: z.boolean(),
  options: z.array(QuestionOptionBaseSchema),
});

export const SingleQuestionDraftSchema = QuestionCommonDraftSchema.extend(
  SingleQuestionBaseSchema.shape
).extend({ allowCustomInput: z.boolean().default(false) });

export const SingleQuestionReleaseSchema = QuestionCommonReleaseSchema.extend(
  SingleQuestionBaseSchema.shape
).extend({ options: z.array(QuestionOptionReleaseSchema).min(1) });

// ----------------------------------------------------------------------------
// Multi question schemas
// ----------------------------------------------------------------------------

const MultiQuestionBaseSchema = z.object({
  type: z.literal('multi'),
  validation: MultiQuestionValidationBaseSchema,
  allowCustomInput: z.boolean(),
  options: z.array(QuestionOptionBaseSchema),
});

export const MultiQuestionDraftSchema = QuestionCommonDraftSchema.extend(
  MultiQuestionBaseSchema.shape
).extend({
  allowCustomInput: z.boolean().default(false),
  validation: MultiQuestionValidationDraftSchema.default({}),
});

const MultiQuestionReleaseSchemaBase = QuestionCommonReleaseSchema.extend(
  MultiQuestionBaseSchema.shape
).extend({
  validation: MultiQuestionValidationReleaseSchema.default({}),
  options: z.array(QuestionOptionReleaseSchema).min(1),
});

export const MultiQuestionReleaseSchema =
  MultiQuestionReleaseSchemaBase.superRefine(refineMultiQuestion);

// ----------------------------------------------------------------------------
// Likert question schemas
// ----------------------------------------------------------------------------

const LikertQuestionBaseSchema = z.object({
  type: z.literal('likert'),
  validation: LikertQuestionValidationBaseSchema,
  allowCustomInput: z.literal(false).default(false),
  leftLabel: z.string().max(64).optional(),
  rightLabel: z.string().max(64).optional(),
});

export const LikertQuestionDraftSchema = QuestionCommonDraftSchema.extend(
  LikertQuestionBaseSchema.shape
).extend({
  validation: LikertQuestionValidationDraftSchema.default({}),
});

const LikertQuestionReleaseSchemaBase = QuestionCommonReleaseSchema.extend(
  LikertQuestionBaseSchema.shape
).extend({
  validation: LikertQuestionValidationReleaseSchema.default({}),
});

export const LikertQuestionReleaseSchema =
  LikertQuestionReleaseSchemaBase.superRefine(refineLikertQuestion);

// ----------------------------------------------------------------------------
// Text question schemas
// ----------------------------------------------------------------------------

const TextQuestionBaseSchema = z.object({
  type: z.literal('text'),
  validation: TextQuestionValidationBaseSchema,
  allowCustomInput: z.literal(true).default(true),
  placeholder: z.string().optional(),
});

export const TextQuestionDraftSchema = QuestionCommonDraftSchema.extend(
  TextQuestionBaseSchema.shape
).extend({
  validation: TextQuestionValidationDraftSchema.default({}),
});

export const TextQuestionReleaseSchema = QuestionCommonReleaseSchema.extend(
  TextQuestionBaseSchema.shape
).extend({
  validation: TextQuestionValidationReleaseSchema.default({}),
});

// ----------------------------------------------------------------------------
// Number question schemas
// ----------------------------------------------------------------------------

const NumberQuestionBaseSchema = z.object({
  type: z.literal('number'),
  validation: NumberQuestionValidationBaseSchema,
  allowCustomInput: z.literal(true).default(true),
  placeholder: z.string().optional(),
});

export const NumberQuestionDraftSchema = QuestionCommonDraftSchema.extend(
  NumberQuestionBaseSchema.shape
).extend({
  validation: NumberQuestionValidationDraftSchema.default({}),
});

export const NumberQuestionReleaseSchema = QuestionCommonReleaseSchema.extend(
  NumberQuestionBaseSchema.shape
).extend({
  validation: NumberQuestionValidationReleaseSchema.default({}),
});

// ----------------------------------------------------------------------------
// Unified question schemas
// ----------------------------------------------------------------------------

export const QuestionDraftSchema = z.discriminatedUnion('type', [
  SingleQuestionDraftSchema,
  MultiQuestionDraftSchema,
  LikertQuestionDraftSchema,
  TextQuestionDraftSchema,
  NumberQuestionDraftSchema,
]);

// We separate 'ReleaseBase' vs. 'ReleaseSchema' because discriminatedUnion only allow for pureObjects, not Effects. Thus, we export individual versions with super-refine, but *also* apply superrefine on the final object again. Inefficient, but necessary.

export const QuestionReleaseSchema = z
  .discriminatedUnion('type', [
    SingleQuestionReleaseSchema,
    MultiQuestionReleaseSchemaBase,
    LikertQuestionReleaseSchemaBase,
    TextQuestionReleaseSchema,
    NumberQuestionReleaseSchema,
  ])
  .superRefine((q, ctx) => {
    if (q.type === 'multi') {
      refineMultiQuestion(q, ctx);
    } else if (q.type === 'likert') {
      refineLikertQuestion(q, ctx);
    }
  });

export type QuestionDraft = z.infer<typeof QuestionDraftSchema>;
export type QuestionRelease = z.infer<typeof QuestionReleaseSchema>;
export type ImageVariant = z.infer<typeof ImageVariantSchema>;

// ============================================================================
// ANSWERS - Runtime answer types and schemas
// ============================================================================

// ----------------------------------------------------------------------------
// Base answer schemas
// ----------------------------------------------------------------------------

const AnswerOptionBaseSchema = z.object({
  source: z.literal('option'),
  optionId: z.string(),
});

const AnswerCustomBaseSchema = z.object({
  source: z.literal('custom'),
  text: z.string(),
});

const SingleAnswerBaseSchema = z.discriminatedUnion('source', [
  AnswerOptionBaseSchema,
  AnswerCustomBaseSchema,
]);

const MultiAnswerBaseSchema = z.array(
  z.discriminatedUnion('source', [AnswerOptionBaseSchema, AnswerCustomBaseSchema])
);

// ----------------------------------------------------------------------------
// Answer schemas (no Draft/Release distinction - runtime only)
// ----------------------------------------------------------------------------

export const SingleAnswerSchema = SingleAnswerBaseSchema;
export const MultiAnswerSchema = MultiAnswerBaseSchema;
export const AnswerSchema = z.union([
  SingleAnswerSchema,
  MultiAnswerSchema,
  z.string(),
  z.number(),
]);

// ----------------------------------------------------------------------------
// Type exports
// ----------------------------------------------------------------------------

export type Answer = z.infer<typeof AnswerSchema>;

export type MultiAnswer = z.infer<typeof MultiAnswerSchema>;

// ----------------------------------------------------------------------------
// Utility schemas
// ----------------------------------------------------------------------------

// Simple Zod schema for coercing a number from string input in UI components
export const NumberInputSchema = z.coerce.number();
