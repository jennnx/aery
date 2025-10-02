import { internalAction } from '../_generated/server';
import { v } from 'convex/values';
import { api } from '../_generated/api';
import { internal } from '../_generated/api';
import { z } from 'zod';
import { ai } from '../lib/ai';
import { generateObject } from 'ai';
import { QuestionSchema } from '@aery/types';

export const runQuizGeneration = internalAction({
  args: {
    userId: v.string(),
    businessProfileId: v.id('businessProfiles'),
    idea: v.object({
      ideaName: v.string(),
      ideaOneLiner: v.string(),
      ideaFullDescription: v.string(),
      ideaSupportingStat: v.object({ text: v.string(), source: v.string() }),
      ideaSlot: v.union(
        v.literal('best'),
        v.literal('runner_up'),
        v.literal('creative')
      ),
    }),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.runMutation(api.quizzes.mutations.createMinimalQuiz, {
      businessProfileId: args.businessProfileId,
      title: args.idea.ideaName,
      purpose: args.idea.ideaFullDescription,
    });

    return null;
  },
});

export const generateQuizFromPrompt = internalAction({
  args: {
    userId: v.string(),
    businessProfileId: v.id('businessProfiles'),
    quizId: v.id('quizzes'),
    prompt: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const QuestionsArraySchema = z.array(QuestionSchema);

    const system = [
      'You generate structured quiz questions ONLY in JSON.',
      'Return an array of question objects conforming to the provided schema.',
      'Supported question types: single, multi, likert, text, number.',
      'Do not include any extra commentary or fields beyond the schema.',
    ].join('\n');

    const { object: questions } = await generateObject({
      model: ai.defaultModel(),
      system,
      prompt: args.prompt,
      schema: QuestionsArraySchema,
    });

    await ctx.runMutation(internal.quizzes.mutations.finalizeQuizGeneration, {
      userId: args.userId,
      quizId: args.quizId,
      questions,
    });

    console.log('[generateQuizFromPrompt] done', { quizId: args.quizId });
    return null;
  },
});
