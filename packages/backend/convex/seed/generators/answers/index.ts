/**
 * Answer generator orchestrator
 * Routes to appropriate generator based on question type
 */

import type { Answer, QuestionDraft } from '@aery/types';
import { generateLikertAnswer } from './likert';
import { generateMultiAnswer } from './multi';
import { generateNumberAnswer } from './number';
import { generateSingleAnswer } from './single';
import { generateTextAnswer } from './text';

/**
 * Generates an answer for any question type
 * @param question Question to answer
 * @returns Answer object or null if skipped
 */
export function generateAnswer(question: QuestionDraft): Answer | null {
  switch (question.type) {
    case 'single':
      return generateSingleAnswer(question);
    case 'multi':
      return generateMultiAnswer(question);
    case 'likert':
      return generateLikertAnswer(question);
    case 'text':
      return generateTextAnswer(question);
    case 'number':
      return generateNumberAnswer(question);
  }
}

/**
 * Generates answers for an array of questions
 * @param questions Array of questions
 * @returns Array of answers (same length as questions, nulls allowed for skipped questions)
 */
export function generateAnswers(questions: QuestionDraft[]): (Answer | null)[] {
  return questions.map(question => generateAnswer(question));
}
