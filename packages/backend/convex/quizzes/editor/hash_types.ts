import { z } from 'zod';

/**
 * Schema for context hash keys
 */
export const ContextHashKeySchema = z.enum(['businessSummary', 'quizSummary', 'entireQuiz']);

export type ContextHashKey = z.infer<typeof ContextHashKeySchema>;
