/**
 * Generate answers for likert scale questions
 */

import type { Answer, QuestionDraft } from '@aery/types';
import { faker } from '@faker-js/faker';

/**
 * Generates a realistic answer for a likert scale question
 * @param question Likert question
 * @returns Number within scale range or null if skipped
 */
export function generateLikertAnswer(
  question: Extract<QuestionDraft, { type: 'likert' }>
): Answer | null {
  // Optional questions have 10% chance of being skipped
  if (!question.required && faker.datatype.boolean({ probability: 0.1 })) {
    return null;
  }

  // Get min/max from validation (default 1-5)
  const min = question.validation?.min ?? 1;
  const max = question.validation?.max ?? 5;

  // Generate random integer within range
  return faker.number.int({ min, max });
}
