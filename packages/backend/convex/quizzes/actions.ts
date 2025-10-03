import { internalAction } from '../_generated/server';
import { v } from 'convex/values';
import { internal } from '../_generated/api';
import { z } from 'zod';
import { ai } from '../lib/ai';
import { generateObject } from 'ai';
import { QuestionSchema } from '@aery/types';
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
    // Schema for the complete quiz generation output
    const QuizGenerationSchema = z.object({
      title: z
        .string()
        .describe('A compelling, concise quiz title (max 10 words)'),
      purpose: z
        .string()
        .describe(
          'A 2-3 sentence description of what the quiz does, what it aims to achieve, and what kind of outcomes the end user can expect.'
        ),
      questions: z.array(QuestionSchema),
    });

    const system = quizGenerationSystemPrompt;

    const { object: quizContent } = await generateObject({
      model: ai.defaultModel(),
      system,
      prompt: args.prompt,
      schema: QuizGenerationSchema,
    });

    // Update quiz metadata (title & purpose)
    await ctx.runMutation(internal.quizzes.mutations.internalUpdateQuizTitle, {
      userId: args.userId,
      quizId: args.quizId,
      title: quizContent.title,
      purpose: quizContent.purpose,
    });

    // Update quiz questions
    await ctx.runMutation(internal.quizzes.mutations.finalizeQuizGeneration, {
      userId: args.userId,
      quizId: args.quizId,
      questions: quizContent.questions,
    });

    console.log('[generateQuizFromPrompt] done', {
      quizId: args.quizId,
      title: quizContent.title,
    });
    return null;
  },
});
