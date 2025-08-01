import { z } from 'zod';
import { QuizSettingsSchema } from './quiz.schemas'; // For delas (partial settings)

// Guard response from LLM (structured output)
export const GuardResponseSchema = z.object({
  isAppropriate: z.boolean(),
  reason: z.string().optional(), // Explanation if rejected
});

export const DeltaContentSchema = z.object({
  changes: QuizSettingsSchema.partial().strict(),
});

export type GuardResponse = z.infer<typeof GuardResponseSchema>;
export type DeltaContent = z.infer<typeof DeltaContentSchema>;
