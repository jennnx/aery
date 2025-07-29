import { z } from 'zod';
import { QuizSettingsSchema } from './quiz.schemas'; // For delas (partial settings)

// Request for chat streaming endpoint (POST /quiz/:id/chat)
export const ChatStreamRequestSchema = z.object({
  message: z.string().min(1, 'Message content is required'),
});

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
