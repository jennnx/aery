import type { OpenRouterProviderOptions } from '@aery/ai';
import { generateObject } from 'ai';
import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { api, internal } from '../_generated/api';
import type { Id } from '../_generated/dataModel';
import { ai } from '../lib/ai';
import { zAction, zInternalAction, zInternalMutation } from '../utils/zod';
import { createOnboardingMetadataPrompt } from './prompts';

export const generateOnboardingMetadata = zInternalAction({
  args: {
    businessName: z.string(),
    businessSummary: z.string(),
    businessResearch: z.string(),
    specialRequests: z.string(),
    researchPack: z.union([z.string(), z.null()]),
  },
  handler: async (_ctx, args): Promise<{ title: string; purpose: string }> => {
    const metadataPrompt = createOnboardingMetadataPrompt(args);

    const { object: metadata } = await generateObject({
      model: ai.model('GEMINI_3_PRO'),
      prompt: metadataPrompt,
      schema: z.object({
        title: z.string(),
        purpose: z.string(),
      }),
      providerOptions: {
        openrouter: {
          reasoning: {
            effort: 'low',
            enabled: true,
          },
        } satisfies OpenRouterProviderOptions,
      },
    });

    return metadata;
  },
});

export const saveOnboardingMetadata = zInternalMutation({
  args: {
    userId: z.string(),
    quizId: zid('quizzes'),
    title: z.string(),
    purpose: z.string(),
  },
  handler: async (ctx, args): Promise<null> => {
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz || quiz.userId !== args.userId) {
      throw new Error('Quiz not found or unauthorized');
    }
    await ctx.db.patch(args.quizId, {
      title: args.title,
      purpose: args.purpose,
    });
    return null;
  },
});

export const updateQuizCreationJobId = zInternalMutation({
  args: {
    userId: z.string(),
    quizId: zid('quizzes'),
    jobId: zid('_scheduled_functions'),
  },
  handler: async (ctx, args): Promise<null> => {
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz || quiz.userId !== args.userId) {
      throw new Error('Quiz not found or unauthorized');
    }
    await ctx.db.patch(args.quizId, {
      creationJobId: args.jobId,
    });
    return null;
  },
});

export const createOnboardingQuiz = zAction({
  args: {
    businessProfileId: zid('businessProfiles'),
    specialRequests: z.string(),
  },
  handler: async (
    ctx,
    args
  ): Promise<{
    quizId: Id<'quizzes'>;
    jobId: Id<'_scheduled_functions'>;
  }> => {
    // Get authenticated user
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error('Unauthorized');
    }
    const userId = identity.subject;

    // Step 1: Get business profile for research pack retrieval
    const profile = await ctx.runQuery(
      internal.businessProfiles.queries._getBusinessProfileForUser,
      {
        businessProfileId: args.businessProfileId,
        workosUserId: userId,
      }
    );

    if (!profile.summary) {
      throw new Error('Business summary unavailable. Complete profiling first.');
    }

    // Step 2: Retrieve research pack via cosine similarity
    const researchPack = await ctx.runAction(internal.researchPacks.actions.getResearchPack, {
      businessSummary: profile.summary,
    });

    // Step 3: Generate metadata (title & purpose) via AI
    const metadata = await ctx.runAction(internal.onboarding.actions.generateOnboardingMetadata, {
      businessName: profile.name,
      businessSummary: profile.summary,
      businessResearch: profile.research ?? '',
      specialRequests: args.specialRequests,
      researchPack,
    });

    // Step 4: Create minimal quiz with generated metadata
    const quizId: Id<'quizzes'> = await ctx.runMutation(api.quizzes.mutations.createMinimalQuiz, {
      businessProfileId: args.businessProfileId,
      title: metadata.title,
      purpose: metadata.purpose,
      markUserOnboarded: false,
    });

    // Step 5: Build prompt for question generation
    const { createOnboardingQuizPrompt } = await import('./prompts');
    const prompt = createOnboardingQuizPrompt({
      businessName: profile.name,
      businessSummary: profile.summary,
      businessResearch: profile.research ?? '',
      specialRequests: args.specialRequests,
      researchPack,
    });

    // Step 6: Schedule parallel generation (questions + welcome + results)
    const jobId: Id<'_scheduled_functions'> = await ctx.scheduler.runAfter(
      0,
      api.quizzes.actions.generateQuiz,
      {
        userId,
        businessProfileId: args.businessProfileId,
        quizId,
        prompt,
        title: metadata.title,
        purpose: metadata.purpose,
      }
    );

    // Step 7: Store the creation job ID on the quiz and track on user
    await ctx.runMutation(internal.onboarding.actions.updateQuizCreationJobId, {
      userId,
      quizId,
      jobId,
    });

    return { quizId, jobId };
  },
});
