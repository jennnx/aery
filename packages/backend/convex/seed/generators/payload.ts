/**
 * Assemble complete QuizDraftPayload
 */

import type { QuizDraftPayload } from '@aery/types';
import { createDefaultConfig, createDefaultResultsDraft } from '@aery/types/helpers';
import { generateQuestions } from './questions';

/**
 * Generates a complete quiz payload with questions, config, and results
 * @param questionCount Number of questions to generate
 * @returns Complete QuizDraftPayload object
 */
export function generateQuizPayload(questionCount: number): QuizDraftPayload {
  const Q = generateQuestions(questionCount);
  const C = createDefaultConfig();
  const results = createDefaultResultsDraft();

  return {
    Q,
    C,
    results,
  } satisfies QuizDraftPayload;
}
