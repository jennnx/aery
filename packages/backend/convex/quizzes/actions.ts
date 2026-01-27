import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { internal } from '../_generated/api';
import { zAction } from '../utils/zod';
import {
  addPexelsImageToWelcome,
  generateLinksArray,
  generateOutputInstructions,
  generateQuestionsFromPrompt,
  generateWelcomeScreen,
  validateBusinessProfile,
} from './generation_helpers';

export const generateQuiz = zAction({
  args: {
    userId: z.string(),
    businessProfileId: zid('businessProfiles'),
    quizId: zid('quizzes'),
    prompt: z.string(),
    title: z.string(),
    purpose: z.string(),
    userRequests: z.string().optional(),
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
    const [questions, welcomeResult, outputInstructions, links] = await Promise.all([
      generateQuestionsFromPrompt(args.prompt),
      generateWelcomeScreen({
        title: args.title,
        purpose: args.purpose,
        businessSummary: profile.summary,
        userRequests: args.userRequests,
      }),
      generateOutputInstructions({
        title: args.title,
        purpose: args.purpose,
        businessResearch: profile.research,
        userRequests: args.userRequests,
      }),
      generateLinksArray(rawProfile.name, rawProfile.websiteUrl),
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
      outputInstructions,
      links,
    });

    return null;
  },
});
