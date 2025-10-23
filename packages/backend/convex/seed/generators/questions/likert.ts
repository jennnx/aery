/**
 * Generate likert scale questions
 */

import type { QuestionDraft } from '@aery/types';
import { faker } from '@faker-js/faker';

/**
 * Generates a realistic likert scale question
 * @param id Question ID (e.g., 'q1', 'q2')
 * @returns Likert question matching LikertQuestionDraftSchema
 */
export function generateLikertQuestion(id: string): Extract<QuestionDraft, { type: 'likert' }> {
  const validation = generateValidation();

  return {
    id,
    type: 'likert',
    prompt: generateQuestionPrompt(),
    hintText: faker.helpers.maybe(() => faker.lorem.sentence()),
    required: faker.datatype.boolean({ probability: 0.8 }),
    allowCustomInput: false,
    leftLabel: faker.helpers.maybe(() => generateLabel()),
    rightLabel: faker.helpers.maybe(() => generateLabel()),
    validation,
  } satisfies Extract<QuestionDraft, { type: 'likert' }>;
}

/**
 * Generates validation with min/max ensuring range ≤ 11
 */
function generateValidation(): { min?: number; max?: number } {
  // Common likert scales
  const scales = [
    { min: 1, max: 5 }, // 5-point scale
    { min: 1, max: 7 }, // 7-point scale
    { min: 1, max: 10 }, // 10-point scale
    { min: 0, max: 10 }, // 0-10 scale
  ];

  return faker.helpers.arrayElement(scales);
}

/**
 * Generates a realistic likert question prompt
 */
function generateQuestionPrompt(): string {
  const templates = [
    () => `How satisfied are you with your ${faker.word.noun()}?`,
    () => `Rate your level of ${faker.word.noun()}:`,
    () => `How likely are you to recommend this ${faker.word.noun()}?`,
    () => `On a scale, how would you rate your ${faker.word.noun()}?`,
    () => `How important is ${faker.word.noun()} to you?`,
  ];

  const generator = faker.helpers.arrayElement(templates);
  return generator();
}

/**
 * Generates a realistic label for the likert scale endpoints
 */
function generateLabel(): string {
  const labels = [
    'Not at all',
    'Extremely',
    'Very unlikely',
    'Very likely',
    'Strongly disagree',
    'Strongly agree',
    'Never',
    'Always',
    'Poor',
    'Excellent',
  ];

  return faker.helpers.arrayElement(labels);
}
