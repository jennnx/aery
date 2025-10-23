/**
 * Question generator orchestrator
 * Generates mixed question types for a quiz
 */

import type { QuestionDraft } from '@aery/types';
import { faker } from '@faker-js/faker';
import { generateLikertQuestion } from './likert';
import { generateMultiQuestion } from './multi';
import { generateNumberQuestion } from './number';
import { generateSingleQuestion } from './single';
import { generateTextQuestion } from './text';

/**
 * Generates an array of mixed question types
 * @param count Number of questions to generate
 * @returns Array of questions with sequential IDs (q1, q2, ...)
 */
export function generateQuestions(count: number): QuestionDraft[] {
  const questions: QuestionDraft[] = [];

  for (let i = 0; i < count; i++) {
    const id = `q${i + 1}`;
    const questionType = faker.helpers.arrayElement([
      'single',
      'multi',
      'likert',
      'text',
      'number',
    ] as const);

    let question: QuestionDraft;

    switch (questionType) {
      case 'single':
        question = generateSingleQuestion(id);
        break;
      case 'multi':
        question = generateMultiQuestion(id);
        break;
      case 'likert':
        question = generateLikertQuestion(id);
        break;
      case 'text':
        question = generateTextQuestion(id);
        break;
      case 'number':
        question = generateNumberQuestion(id);
        break;
    }

    questions.push(question);
  }

  return questions;
}
