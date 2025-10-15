import type { QuestionDraft } from '@aery/types';
import { LLMQuestionSchema } from '@aery/types';
import { z } from 'zod';

/**
 * Result type for LLM question conversion
 */
export type ConversionResult =
  | { ok: true; questions: Array<QuestionDraft> }
  | { ok: false; errors: Array<string> };

/**
 * Converts LLM-generated questions (without IDs) to Draft question format (still without IDs).
 *
 * This function validates the LLM output against the LLMQuestionSchema and transforms it
 * into the QuestionDraft format. IDs are not added here - they will be assigned later
 * by assignQuestionAndOptionIds().
 *
 * @param llmQuestions - Array of questions from LLM generation (no IDs)
 * @returns Conversion result with questions or errors
 */
export function convertLLMQuestionsToDraft(llmQuestions: unknown): ConversionResult {
  // Validate input array structure
  if (!Array.isArray(llmQuestions)) {
    return {
      ok: false,
      errors: ['Input must be an array of questions'],
    };
  }

  // Validate each question against LLMQuestionSchema
  const questionsArraySchema = z.array(LLMQuestionSchema);
  const validationResult = questionsArraySchema.safeParse(llmQuestions);

  if (!validationResult.success) {
    const errors: Array<string> = [];
    for (const issue of validationResult.error.issues) {
      const path = issue.path.length > 0 ? `questions[${issue.path.join('.')}]` : 'questions';
      errors.push(`${path}: ${issue.message}`);
    }
    return { ok: false, errors };
  }

  // Transform each LLM question to Draft format (with placeholder IDs)
  const draftQuestions: Array<QuestionDraft> = validationResult.data.map(llmQ => {
    // Create base question with placeholder ID (will be replaced by assignQuestionAndOptionIds)
    const baseQuestion = {
      id: '', // Placeholder - will be replaced with UUID
      type: llmQ.type,
      prompt: llmQ.prompt,
      required: llmQ.required,
      ...(llmQ.hintText !== undefined && { hintText: llmQ.hintText }),
    };

    // Add type-specific fields based on question type
    switch (llmQ.type) {
      case 'single':
        return {
          ...baseQuestion,
          type: 'single' as const,
          options: llmQ.options.map(opt => ({ id: '', label: opt.label })), // Placeholder IDs
          allowCustomInput: llmQ.allowCustomInput ?? false,
        };

      case 'multi':
        return {
          ...baseQuestion,
          type: 'multi' as const,
          options: llmQ.options.map(opt => ({ id: '', label: opt.label })), // Placeholder IDs
          allowCustomInput: llmQ.allowCustomInput ?? false,
          validation: llmQ.validation ?? {},
        };

      case 'likert':
        return {
          ...baseQuestion,
          type: 'likert' as const,
          allowCustomInput: false,
          ...(llmQ.leftLabel !== undefined && { leftLabel: llmQ.leftLabel }),
          ...(llmQ.rightLabel !== undefined && { rightLabel: llmQ.rightLabel }),
          validation: llmQ.validation ?? {},
        };

      case 'text':
        return {
          ...baseQuestion,
          type: 'text' as const,
          allowCustomInput: true,
          ...(llmQ.placeholder !== undefined && { placeholder: llmQ.placeholder }),
          validation: llmQ.validation ?? {},
        };

      case 'number':
        return {
          ...baseQuestion,
          type: 'number' as const,
          allowCustomInput: true,
          ...(llmQ.placeholder !== undefined && { placeholder: llmQ.placeholder }),
          validation: llmQ.validation ?? {},
        };

      default: {
        // TypeScript exhaustiveness check
        const _exhaustive: never = llmQ;
        throw new Error(`Unhandled question type: ${JSON.stringify(_exhaustive)}`);
      }
    }
  });

  return { ok: true, questions: draftQuestions };
}
