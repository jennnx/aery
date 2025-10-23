/**
 * Generate text input questions
 */

import type { QuestionDraft } from '@aery/types';
import { faker } from '@faker-js/faker';

/**
 * Generates a realistic text input question
 * @param id Question ID (e.g., 'q1', 'q2')
 * @returns Text question matching TextQuestionDraftSchema
 */
export function generateTextQuestion(id: string): Extract<QuestionDraft, { type: 'text' }> {
  const validation = generateValidation();

  return {
    id,
    type: 'text',
    prompt: generateQuestionPrompt(),
    hintText: faker.helpers.maybe(() => faker.lorem.sentence()),
    required: faker.datatype.boolean({ probability: 0.8 }),
    allowCustomInput: true,
    placeholder: faker.helpers.maybe(() => generatePlaceholder()),
    validation,
  } satisfies Extract<QuestionDraft, { type: 'text' }>;
}

/**
 * Generates validation with minLength/maxLength constraints
 */
function generateValidation(): {
  minLength?: number;
  maxLength?: number;
  pattern?: string;
} {
  const hasMin = faker.datatype.boolean({ probability: 0.5 });
  const hasMax = faker.datatype.boolean({ probability: 0.7 });
  const hasPattern = faker.datatype.boolean({ probability: 0.2 });

  const validation: { minLength?: number; maxLength?: number; pattern?: string } = {};

  if (hasMin) {
    validation.minLength = faker.number.int({ min: 0, max: 20 });
  }

  if (hasMax) {
    const minValue = validation.minLength ?? 0;
    validation.maxLength = faker.number.int({ min: Math.max(minValue, 10), max: 500 });
  }

  if (hasPattern) {
    validation.pattern = generatePattern();
  }

  return validation;
}

/**
 * Generates a realistic question prompt
 */
function generateQuestionPrompt(): string {
  const templates = [
    () => `What is your ${faker.word.noun()}?`,
    () => `Please describe your ${faker.word.noun()}:`,
    () => `Tell us about your ${faker.word.noun()}:`,
    () => `Enter your ${faker.word.noun()}:`,
    () => `What ${faker.word.noun()} would you like to share?`,
  ];

  const generator = faker.helpers.arrayElement(templates);
  return generator();
}

/**
 * Generates a realistic placeholder
 */
function generatePlaceholder(): string {
  const templates = [
    () => `Enter ${faker.word.noun()}...`,
    () => `Type your ${faker.word.noun()} here`,
    () => `e.g., ${faker.word.adjective()} ${faker.word.noun()}`,
  ];

  const generator = faker.helpers.arrayElement(templates);
  return generator();
}

/**
 * Generates a valid regex pattern
 */
function generatePattern(): string {
  // Simple, commonly-used regex patterns
  const patterns = [
    '^[A-Za-z ]+$', // Letters and spaces only
    '^[0-9]+$', // Numbers only
    '^[A-Za-z0-9]+$', // Alphanumeric only
    '^.{5,}$', // At least 5 characters
  ];

  return faker.helpers.arrayElement(patterns);
}
