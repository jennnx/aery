import { JsonValueSchema } from '$/generated/prisma/zod';
import { z } from 'zod';
import { QuizSettingsSchema } from './quiz.schemas'; // For deltas (partial settings)

// Request to send a user message (frontend payload)
export const SendChatMessageRequestSchema = z.object({
  quizId: z.string().cuid2(),
  content: z.string().min(1, 'Message content is required'),
  deltas: QuizSettingsSchema.partial().optional(), // Optional partial updates to quiz settings
});

// Guard response from LLM (structured output)
export const GuardResponseSchema = z.object({
  isAppropriate: z.boolean(),
  reason: z.string().optional(), // Explanation if rejected
});

// Persist message input (internal)
export const PersistMessageInputSchema = z.object({
  quizChatId: z.string().cuid2(),
  role: z.enum(['user', 'assistant', 'system']), // Align with SDK roles; extend for 'tool' later
  content: JsonValueSchema, // String or array for multi-part (SDK compat)
  metadata: JsonValueSchema.optional(), // E.g., { partial: true, error: 'msg' }
});

export const DeltaContentSchema = z.object({
  changes: QuizSettingsSchema.partial().strict(),
});

export type SendChatMessageRequest = z.infer<
  typeof SendChatMessageRequestSchema
>;
export type GuardResponse = z.infer<typeof GuardResponseSchema>;
export type PersistMessageInput = z.infer<typeof PersistMessageInputSchema>;
export type DeltaContent = z.infer<typeof DeltaContentSchema>;
