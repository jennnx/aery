import type { QuestionDraft } from '@aery/types';

/**
 * Recursively assign unique IDs to all questions and their options.
 * Overwrites any LLM-generated IDs with fresh UUIDs to guarantee uniqueness.
 *
 * This ensures structural integrity regardless of LLM output quality.
 * Each question and option receives a cryptographically secure UUID.
 *
 * @param questions - Array of questions from LLM generation
 * @returns New array with all IDs assigned
 */
export function assignQuestionAndOptionIds(questions: Array<QuestionDraft>): Array<QuestionDraft> {
  return questions.map(q => {
    const newQuestionId = crypto.randomUUID();
    const baseQuestion = { ...q, id: newQuestionId };

    // If question has options (single/multi types), assign new IDs to each option
    if ('options' in baseQuestion && Array.isArray(baseQuestion.options)) {
      return {
        ...baseQuestion,
        options: baseQuestion.options.map(opt => ({
          ...opt,
          id: crypto.randomUUID(),
        })),
      };
    }

    return baseQuestion;
  });
}
