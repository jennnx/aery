/**
 * Generate options for single/multi-choice questions
 */

import type { QuestionOption } from '@aery/types';
import { faker } from '@faker-js/faker';

/**
 * Generates an array of realistic question options
 * @param count Number of options to generate (typically 2-5)
 * @returns Array of options with unique IDs and realistic labels
 */
export function generateOptions(count: number): QuestionOption[] {
  const options: QuestionOption[] = [];

  for (let i = 0; i < count; i++) {
    options.push({
      id: `opt${i + 1}`,
      label: generateOptionLabel(),
    });
  }

  return options;
}

/**
 * Generates a realistic option label using faker
 */
function generateOptionLabel(): string {
  const templates = [
    () => faker.word.adjective(),
    () => faker.word.noun(),
    () => `${faker.word.adjective()} ${faker.word.noun()}`,
    () => faker.company.buzzPhrase(),
    () => faker.hacker.ingverb(),
  ];

  const generator = faker.helpers.arrayElement(templates);
  const text = generator();
  return text.charAt(0).toUpperCase() + text.slice(1);
}
