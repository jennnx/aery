import { z } from 'zod';

export const zQuestionPlanSchema = z.object({
  type: z.enum(['single', 'multi', 'likert', 'text', 'number']).optional(),
  prompt: z.string().min(1).optional(),
  hintText: z.string().optional().nullable(),
  required: z.boolean().optional(),
  allowCustomInput: z.boolean().optional(),
  optionsReplace: z.array(z.string().min(1)).optional(),
  options: z
    .array(
      z.union([
        z.object({
          op: z.literal('set'),
          index: z.number().int().min(0),
          label: z.string().min(1),
        }),
        z.object({
          op: z.literal('insert'),
          index: z.number().int().min(0),
          label: z.string().min(1),
        }),
        z.object({ op: z.literal('remove'), index: z.number().int().min(0) }),
      ])
    )
    .optional(),
  multi: z
    .object({
      minSelections: z.number().int().min(0),
      maxSelections: z.number().int().min(0),
    })
    .partial()
    .optional(),
  likert: z
    .object({
      min: z.number().int().min(1),
      max: z.number().int().min(1),
      leftLabel: z.string().optional(),
      rightLabel: z.string().optional(),
    })
    .partial()
    .optional(),
  text: z
    .object({
      minLength: z.number().int().min(0),
      maxLength: z.number().int().min(0),
    })
    .partial()
    .optional(),
  number: z
    .object({
      minValue: z.number(),
      maxValue: z.number(),
      integer: z.boolean(),
    })
    .partial()
    .optional(),
  images: z.object({ clear: z.boolean() }).partial().optional(),
  rationale: z.string().optional(),
});

export const zWelcomePlanSchema = z.object({
  title: z.string().min(1).optional(),
  subtitle: z.string().min(1).optional(),
  ctaLabel: z.string().min(1).optional(),
  rationale: z.string().optional(),
});

export const zPageEditPlanSchema = z.union([
  z.object({
    kind: z.literal('question'),
    questionId: z.string(),
    changes: zQuestionPlanSchema,
  }),
  z.object({ kind: z.literal('welcome'), changes: zWelcomePlanSchema }),
]);
