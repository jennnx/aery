import { RESULT_PROMPT_MAX_LENGTH } from '@aery/types';
import { generateObject } from 'ai';

import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { api, internal } from '../_generated/api';

import { ai } from '../lib/ai';
import { zAction } from '../utils/zod';
import {
  addPexelsImageToWelcome,
  generateLinksArray,
  generateQuestionsFromPrompt,
  generateResultsPrompt,
  generateWelcomeScreen,
  validateBusinessProfile,
} from './generation_helpers';
import { buildResultsAuthorPrompt } from './prompts';

export const generateQuiz = zAction({
  args: {
    userId: z.string(),
    businessProfileId: zid('businessProfiles'),
    quizId: zid('quizzes'),
    prompt: z.string(),
    title: z.string(),
    purpose: z.string(),
  },
  returns: z.null(),
  handler: async (ctx, args) => {
    // Fetch and validate business profile
    const rawProfile = await ctx.runQuery(
      internal.businessProfiles.queries._getBusinessProfileForUser,
      {
        businessProfileId: args.businessProfileId,
        workosUserId: args.userId,
      }
    );

    const profile = validateBusinessProfile(rawProfile);

    // Generate all quiz components in parallel
    const [questions, welcomeResult, resultsPrompt, links] = await Promise.all([
      generateQuestionsFromPrompt(args.prompt),
      generateWelcomeScreen({
        title: args.title,
        purpose: args.purpose,
        businessSummary: profile.summary,
      }),
      generateResultsPrompt({
        title: args.title,
        purpose: args.purpose,
        businessResearch: profile.research,
      }),
      generateLinksArray(rawProfile.websiteUrl ?? `${rawProfile.name} - ${profile.summary}`),
    ]);

    // Add Pexels image to welcome screen if needed
    const welcome = await addPexelsImageToWelcome(
      welcomeResult.welcome,
      welcomeResult.imageSearchTerm
    );

    // Finalize quiz generation by updating the draft
    await ctx.runMutation(internal.quizzes.mutations.finalizeQuizGeneration, {
      userId: args.userId,
      quizId: args.quizId,
      questions,
      welcome,
      resultsPrompt,
      links,
    });

    return null;
  },
});

export const regenerateResultsPrompt = zAction({
  args: {
    quizId: zid('quizzes'),
    userRequests: z.string().optional(),
  },
  handler: async (ctx, args) => {
    const quiz = await ctx.runQuery(api.quizzes.queries.getQuizMeta, { quizId: args.quizId });

    if (!quiz) throw new Error('Expected quiz, but got none');

    const profile = await ctx.runQuery(api.businessProfiles.queries.getBusinessProfileById, {
      businessProfileId: quiz.businessProfileId,
    });

    if (!profile || !profile.research) throw new Error('Expected profile, but got none');

    let prompt = buildResultsAuthorPrompt({
      title: quiz.title,
      purpose: quiz.purpose,
      businessResearch: profile.research,
    });

    if (args.userRequests) {
      prompt += `\n\n\n\n<additional_user_requests>In addition to the above, the owner of the business specifically requested the following additional instructions when generating or filling in the results prompt. The user's request comes first. If some of these following instructions require changing the template outside of the fields in the curly braces, please do so: ${args.userRequests}</additional_user_requests>`;
    }

    const { object } = await generateObject({
      model: ai.defaultModel(),
      prompt,
      schema: z.object({
        prompt: z.string().max(RESULT_PROMPT_MAX_LENGTH),
      }),
    });

    return object.prompt;
  },
});
