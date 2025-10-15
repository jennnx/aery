import { LLMQuestionSchema } from '@aery/types';
import { generateObject } from 'ai';
import { v } from 'convex/values';
import { z } from 'zod';
import { internal } from '../_generated/api';
import { internalAction } from '../_generated/server';
import { ai } from '../lib/ai';
import { assignQuestionAndOptionIds } from './assign_ids';
import { convertLLMQuestionsToDraft } from './llm_to_draft';
import { quizGenerationSystemPrompt } from './prompts';

export const generateQuizFromPrompt = internalAction({
  args: {
    userId: v.string(),
    businessProfileId: v.id('businessProfiles'),
    quizId: v.id('quizzes'),
    prompt: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    // Schema for question generation only
    // Uses simplified LLMQuestionSchema for better LLM accuracy
    const QuizGenerationSchema = z.object({
      questions: z.array(LLMQuestionSchema),
    });

    const system = quizGenerationSystemPrompt;

    const { object: quizContent } = await generateObject({
      model: ai.defaultModel(),
      system,
      prompt: args.prompt,
      schema: QuizGenerationSchema,
    });

    // Convert LLM questions to Draft format
    const conversionResult = convertLLMQuestionsToDraft(quizContent.questions);
    if (!conversionResult.ok) {
      console.error('[generateQuizFromPrompt] LLM question conversion failed', {
        quizId: args.quizId,
        errors: conversionResult.errors,
      });
      throw new Error(
        `Failed to convert LLM questions to draft format: ${conversionResult.errors.join(', ')}`
      );
    }

    // Assign cryptographically secure IDs to all questions and options
    const questionsWithIds = assignQuestionAndOptionIds(conversionResult.questions);

    // Update quiz questions
    await ctx.runMutation(internal.quizzes.mutations.finalizeQuizGeneration, {
      userId: args.userId,
      quizId: args.quizId,
      questions: questionsWithIds,
    });

    console.log('[generateQuizFromPrompt] done', {
      quizId: args.quizId,
      questionCount: questionsWithIds.length,
    });
    return null;
  },
});
