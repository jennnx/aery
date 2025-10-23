/**
 * Generate multi-choice questions
 */

import type { QuestionDraft } from '@aery/types';
import { faker } from '@faker-js/faker';
import { generateOptions } from '../options';

/**
 * Generates a realistic multi-choice question
 * @param id Question ID (e.g., 'q1', 'q2')
 * @returns Multi-choice question matching MultiQuestionDraftSchema
 */
export function generateMultiQuestion(id: string): Extract<QuestionDraft, { type: 'multi' }> {
  const numOptions = faker.number.int({ min: 2, max: 5 });
  const options = generateOptions(numOptions);

  // Generate reasonable validation constraints
  const validation = generateValidation(numOptions);

  return {
    id,
    type: 'multi',
    prompt: generateQuestionPrompt(),
    hintText: faker.helpers.maybe(() => faker.lorem.sentence()),
    required: faker.datatype.boolean({ probability: 0.8 }),
    allowCustomInput: faker.datatype.boolean({ probability: 0.2 }),
    options,
    validation,
  } satisfies Extract<QuestionDraft, { type: 'multi' }>;
}

/**
 * Generates realistic validation constraints that respect option count
 */
function generateValidation(numOptions: number): {
  minSelections?: number;
  maxSelections?: number;
} {
  // Sometimes no validation at all
  if (faker.datatype.boolean({ probability: 0.3 })) {
    return {};
  }

  const hasMin = faker.datatype.boolean({ probability: 0.6 });
  const hasMax = faker.datatype.boolean({ probability: 0.6 });

  const validation: { minSelections?: number; maxSelections?: number } = {};

  if (hasMin) {
    validation.minSelections = faker.number.int({ min: 0, max: numOptions });
  }

  if (hasMax) {
    const minValue = validation.minSelections ?? 0;
    validation.maxSelections = faker.number.int({ min: minValue, max: numOptions });
  }

  return validation;
}

/**
 * Generates a realistic question prompt ending with '?'
 */
function generateQuestionPrompt(): string {
  const templates = [
    () => `Which of these ${faker.word.noun()}s apply to you?`,
    () => `Select all ${faker.word.noun()}s that interest you:`,
    () => `What ${faker.word.noun()}s are you looking for? (Select all that apply)`,
    () => `Which of the following ${faker.word.noun()}s do you prefer?`,
    () => `Choose all ${faker.word.noun()}s that fit your needs:`,
  ];

  const generator = faker.helpers.arrayElement(templates);
  return generator();
}
