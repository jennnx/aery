/**
 * Generate answers for multi-choice questions
 */

import type { Answer, MultiAnswer, QuestionDraft } from '@aery/types';
import { faker } from '@faker-js/faker';

/**
 * Generates a realistic answer for a multi-choice question
 * @param question Multi-choice question
 * @returns Array of answer objects or null if skipped
 */
export function generateMultiAnswer(
  question: Extract<QuestionDraft, { type: 'multi' }>
): Answer | null {
  // Check if question is skippable (minSelections === 0 && !required)
  const minSelections = question.validation?.minSelections ?? 0;
  const isSkippable = !question.required && minSelections === 0;

  if (isSkippable && faker.datatype.boolean({ probability: 0.1 })) {
    return null;
  }

  // Determine selection constraints
  const maxSelections = question.validation?.maxSelections ?? question.options.length;
  const effectiveMin = Math.max(minSelections, 1); // At least 1 for non-skippable
  const effectiveMax = Math.min(maxSelections, question.options.length);

  // Ensure min <= max (defensive check)
  const finalMin = Math.min(effectiveMin, effectiveMax);
  const finalMax = Math.max(effectiveMin, effectiveMax);

  // Generate random count within range
  const count = faker.number.int({ min: finalMin, max: finalMax });

  // Shuffle options and take random subset
  const shuffled = faker.helpers.shuffle([...question.options]);
  const selectedOptions = shuffled.slice(0, count);

  // Generate answer array
  const answers: MultiAnswer = [];

  for (const option of selectedOptions) {
    // 20% chance of custom input if allowed
    if (question.allowCustomInput && faker.datatype.boolean({ probability: 0.2 })) {
      answers.push({
        source: 'custom',
        text: faker.lorem.sentence(),
      });
    } else {
      answers.push({
        source: 'option',
        optionId: option.id,
      });
    }
  }

  return answers;
}
