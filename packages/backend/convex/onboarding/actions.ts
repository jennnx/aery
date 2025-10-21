import { generateObject } from 'ai';
import { v } from 'convex/values';
import { z } from 'zod';
import { api, internal } from '../_generated/api';
import type { Id } from '../_generated/dataModel';
import { action, internalAction, internalMutation } from '../_generated/server';
import { ai } from '../lib/ai';
import { createOnboardingMetadataPrompt } from './prompts';

export const generateOnboardingMetadata = internalAction({
  args: {
    businessName: v.string(),
    businessSummary: v.string(),
    businessResearch: v.string(),
    specialRequests: v.string(),
    researchPack: v.union(v.string(), v.null()),
  },
  returns: v.object({
    title: v.string(),
    purpose: v.string(),
  }),
  handler: async (_ctx, args) => {
    const metadataPrompt = createOnboardingMetadataPrompt(args);

    const { object: metadata } = await generateObject({
      model: ai.defaultModel(),
      prompt: metadataPrompt,
      schema: z.object({
        title: z.string(),
        purpose: z.string(),
      }),
    });

    return metadata;
  },
});

export const saveOnboardingMetadata = internalMutation({
  args: {
    userId: v.string(),
    quizId: v.id('quizzes'),
    title: v.string(),
    purpose: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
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

export const updateQuizCreationJobId = internalMutation({
  args: {
    userId: v.string(),
    quizId: v.id('quizzes'),
    jobId: v.id('_scheduled_functions'),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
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

export const createOnboardingQuiz = action({
  args: {
    businessProfileId: v.id('businessProfiles'),
    specialRequests: v.string(),
  },
  returns: v.object({
    quizId: v.id('quizzes'),
    jobId: v.id('_scheduled_functions'),
  }),
  handler: async (ctx, args) => {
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
