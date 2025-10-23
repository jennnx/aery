/**
 * Generate answers for number input questions
 */

import type { Answer, QuestionDraft } from '@aery/types';
import { faker } from '@faker-js/faker';

/**
 * Generates a realistic answer for a number input question
 * @param question Number question
 * @returns Number or null if skipped
 */
export function generateNumberAnswer(
  question: Extract<QuestionDraft, { type: 'number' }>
): Answer | null {
  // Optional questions have 10% chance of being skipped
  if (!question.required && faker.datatype.boolean({ probability: 0.1 })) {
    return null;
  }

  const minValue = question.validation?.minValue ?? 0;
  const maxValue = question.validation?.maxValue ?? 100;
  const integer = question.validation?.integer ?? false;

  // Generate number based on integer flag
  if (integer) {
    return faker.number.int({ min: minValue, max: maxValue });
  }

  return faker.number.float({ min: minValue, max: maxValue });
}
