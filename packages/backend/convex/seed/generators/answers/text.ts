/**
 * Generate answers for text input questions
 */

import type { Answer, QuestionDraft } from '@aery/types';
import { faker } from '@faker-js/faker';

/**
 * Generates a realistic answer for a text input question
 * @param question Text question
 * @returns Text string or null if skipped
 */
export function generateTextAnswer(
  question: Extract<QuestionDraft, { type: 'text' }>
): Answer | null {
  // Optional questions have 10% chance of being skipped
  if (!question.required && faker.datatype.boolean({ probability: 0.1 })) {
    return null;
  }

  const minLength = question.validation?.minLength ?? 10;
  const maxLength = question.validation?.maxLength ?? 200;

  // Generate text of appropriate length
  let text = '';

  // Build text up to desired length
  while (text.length < minLength) {
    const sentence = faker.lorem.sentence();
    text += text.length > 0 ? ` ${sentence}` : sentence;
  }

  // Trim to max length if needed
  if (text.length > maxLength) {
    text = text.substring(0, maxLength).trim();
    // Remove partial word at end
    const lastSpace = text.lastIndexOf(' ');
    if (lastSpace > 0) {
      text = text.substring(0, lastSpace);
    }
  }

  return text;
}
