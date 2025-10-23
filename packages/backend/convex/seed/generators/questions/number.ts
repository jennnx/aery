/**
 * Generate number input questions
 */

import type { QuestionDraft } from '@aery/types';
import { faker } from '@faker-js/faker';

/**
 * Generates a realistic number input question
 * @param id Question ID (e.g., 'q1', 'q2')
 * @returns Number question matching NumberQuestionDraftSchema
 */
export function generateNumberQuestion(id: string): Extract<QuestionDraft, { type: 'number' }> {
  const validation = generateValidation();

  return {
    id,
    type: 'number',
    prompt: generateQuestionPrompt(),
    hintText: faker.helpers.maybe(() => faker.lorem.sentence()),
    required: faker.datatype.boolean({ probability: 0.8 }),
    allowCustomInput: true,
    placeholder: faker.helpers.maybe(() => generatePlaceholder()),
    validation,
  } satisfies Extract<QuestionDraft, { type: 'number' }>;
}

/**
 * Generates validation with minValue/maxValue constraints
 */
function generateValidation(): {
  minValue?: number;
  maxValue?: number;
  integer?: boolean;
} {
  const hasMin = faker.datatype.boolean({ probability: 0.6 });
  const hasMax = faker.datatype.boolean({ probability: 0.6 });
  const hasInteger = faker.datatype.boolean({ probability: 0.5 });

  const validation: { minValue?: number; maxValue?: number; integer?: boolean } = {};

  if (hasMin) {
    validation.minValue = faker.number.int({ min: 0, max: 100 });
  }

  if (hasMax) {
    const minValue = validation.minValue ?? 0;
    validation.maxValue = faker.number.int({ min: Math.max(minValue + 1, 1), max: 1000 });
  }

  if (hasInteger) {
    validation.integer = true;
  }

  return validation;
}

/**
 * Generates a realistic question prompt
 */
function generateQuestionPrompt(): string {
  const templates = [
    () => `How many ${faker.word.noun()}s do you have?`,
    () => `What is your ${faker.word.noun()} count?`,
    () => `Enter the number of ${faker.word.noun()}s:`,
    () => `What ${faker.word.noun()} value would you like?`,
    () => `How much ${faker.word.noun()} do you need?`,
  ];

  const generator = faker.helpers.arrayElement(templates);
  return generator();
}

/**
 * Generates a realistic placeholder
 */
function generatePlaceholder(): string {
  const templates = [
    () => 'Enter a number...',
    () => 'e.g., 10',
    () => 'Type amount here',
    () => '0',
  ];

  const generator = faker.helpers.arrayElement(templates);
  return generator();
}
