import { z } from 'zod';

/**
 * Schema for context hash keys
 */
export const ContextHashKeySchema = z.enum([
  'businessSummary',
  'quizSummary',
  'entireQuiz',
  'questions',
  'welcomeScreen',
  'results',
  'theme',
  'leadConfig',
]);

export type ContextHashKey = z.infer<typeof ContextHashKeySchema>;
