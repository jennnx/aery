import { RESULT_PROMPT_MAX_LENGTH } from '@aery/types';
import { generateObject, generateText } from 'ai';

import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { api, internal } from '../_generated/api';

import { ai } from '../lib/ai';
import { computeHash } from '../lib/compute_hash';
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
import { buildResultsSummaryPrompt } from './prompts/results_summary';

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

// Generate a human-readable summary of the results prompt
export const generateResultsSummary = zAction({
  args: {
    quizId: zid('quizzes'),
  },
  returns: z.union([
    z.object({
      ok: z.literal(true),
      summary: z.string(),
      hash: z.string(),
    }),
    z.object({
      ok: z.literal(false),
      code: z.string(),
      message: z.string().optional(),
    }),
  ]),
  handler: async (
    ctx,
    args
  ): Promise<
    | {
        ok: true;
        summary: string;
        hash: string;
      }
    | {
        ok: false;
        code: string;
        message: string | undefined;
      }
  > => {
    // This query automatically checks for auth + quiz ownership
    const draft = await ctx.runQuery(api.quizzes.queries.getDraft, { quizId: args.quizId });
    if (!draft) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: 'Quiz not found',
      };
    }

    const prompt = draft.payload.results.prompt;
    if (!prompt?.trim()) {
      return {
        ok: false,
        code: 'EMPTY_PROMPT',
        message: 'Prompt is missing',
      };
    }

    const result = await generateText({
      prompt: buildResultsSummaryPrompt(prompt),
      model: ai.defaultModel(),
      temperature: 0.2,
    });

    const summary = result.text;
    const hash = await computeHash(prompt);

    return {
      ok: true as const,
      summary,
      hash,
    };
  },
});
