/**
 * Generate single-choice questions
 */

import type { QuestionDraft } from '@aery/types';
import { faker } from '@faker-js/faker';
import { generateOptions } from '../options';

/**
 * Generates a realistic single-choice question
 * @param id Question ID (e.g., 'q1', 'q2')
 * @returns Single-choice question matching SingleQuestionDraftSchema
 */
export function generateSingleQuestion(id: string): Extract<QuestionDraft, { type: 'single' }> {
  const numOptions = faker.number.int({ min: 2, max: 5 });

  return {
    id,
    type: 'single',
    prompt: generateQuestionPrompt(),
    hintText: faker.helpers.maybe(() => faker.lorem.sentence()),
    required: faker.datatype.boolean({ probability: 0.8 }),
    allowCustomInput: faker.datatype.boolean({ probability: 0.2 }),
    options: generateOptions(numOptions),
  } satisfies QuestionDraft;
}

/**
 * Generates a realistic question prompt ending with '?'
 */
function generateQuestionPrompt(): string {
  const templates = [
    () => `What is your preferred ${faker.word.noun()}?`,
    () => `How would you describe your ${faker.word.noun()}?`,
    () => `Which ${faker.word.noun()} best fits your needs?`,
    () => `What type of ${faker.word.noun()} are you looking for?`,
    () => `Which of these ${faker.word.noun()}s interests you most?`,
  ];

  const generator = faker.helpers.arrayElement(templates);
  return generator();
}
