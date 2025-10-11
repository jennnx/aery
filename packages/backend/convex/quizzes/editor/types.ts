import type { UIMessage } from 'ai';
import { v } from 'convex/values';
import z from 'zod';
import type { zPageEditPlanSchema, zQuestionPlanSchema, zWelcomePlanSchema } from './schema';

export type EditorUIMessage = UIMessage<never, never, never>;

// Define Zod schema first, then derive TypeScript type from it
export const FieldEditTargetSchema = z.union([
  z.object({
    kind: z.literal('welcome'),
    field: z.string(),
  }),
  z.object({
    kind: z.literal('question'),
    questionId: z.string(),
    field: z.string(),
    optionId: z.string().optional(),
  }),
  z.object({
    kind: z.literal('option'),
    questionId: z.string(),
    optionIndex: z.number(),
    field: z.string(),
  }),
]);

export type FieldEditTarget = z.infer<typeof FieldEditTargetSchema>;

// Convex validator for FieldEditTarget (for use in Convex functions)
export const FieldEditTargetValidator = v.union(
  v.object({ kind: v.literal('welcome'), field: v.string() }),
  v.object({
    kind: v.literal('question'),
    questionId: v.string(),
    field: v.string(),
    optionId: v.optional(v.string()),
  }),
  v.object({
    kind: v.literal('option'),
    questionId: v.string(),
    optionIndex: v.number(),
    field: v.string(),
  })
);

export type FieldEditQuestionContext = {
  prompt?: string;
  hintText?: string;
  optionLabels?: string[];
} | null;

// -----------------------
// Page-wide plan types
// Single source of truth: Zod schemas defined in schema.ts, types derived here
// -----------------------

export type QuestionPlan = z.infer<typeof zQuestionPlanSchema>;
export type WelcomePlan = z.infer<typeof zWelcomePlanSchema>;
export type PageEditPlan = z.infer<typeof zPageEditPlanSchema>;
