/**
 * Generate answers for single-choice questions
 */

import type { Answer, QuestionDraft } from '@aery/types';
import { faker } from '@faker-js/faker';

/**
 * Generates a realistic answer for a single-choice question
 * @param question Single-choice question
 * @returns Answer object or null if skipped
 */
export function generateSingleAnswer(
  question: Extract<QuestionDraft, { type: 'single' }>
): Answer | null {
  // Optional questions have 10% chance of being skipped
  if (!question.required && faker.datatype.boolean({ probability: 0.1 })) {
    return null;
  }

  // 20% chance of custom input if allowed
  if (question.allowCustomInput && faker.datatype.boolean({ probability: 0.2 })) {
    return {
      source: 'custom',
      text: faker.lorem.sentence(),
    };
  }

  // Default: Select a random option
  const option = faker.helpers.arrayElement(question.options);
  return {
    source: 'option',
    optionId: option.id,
  };
}
