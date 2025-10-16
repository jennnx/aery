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
    userId: v.string(),
    businessProfileId: v.id('businessProfiles'),
    specialRequests: v.string(),
  },
  returns: v.object({
    title: v.string(),
    purpose: v.string(),
  }),
  handler: async (ctx, args) => {
    const profile = await ctx.runQuery(
      internal.businessProfiles.queries._getBusinessProfileForUser,
      {
        businessProfileId: args.businessProfileId,
        workosUserId: args.userId,
      }
    );

    if (!profile.summary) {
      throw new Error('Business summary unavailable. Complete profiling first.');
    }

    const metadataPrompt = createOnboardingMetadataPrompt({
      businessName: profile.name,
      businessSummary: profile.summary,
      businessResearch: profile.research ?? '',
      specialRequests: args.specialRequests,
    });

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

    // Step 1: Generate metadata (title & purpose) via AI
    const metadata = await ctx.runAction(internal.onboarding.actions.generateOnboardingMetadata, {
      userId,
      businessProfileId: args.businessProfileId,
      specialRequests: args.specialRequests,
    });

    // Step 2: Create minimal quiz with generated metadata
    const quizId = (await ctx.runMutation(api.quizzes.mutations.createMinimalQuiz, {
      businessProfileId: args.businessProfileId,
      title: metadata.title,
      purpose: metadata.purpose,
      markUserOnboarded: false,
    })) as Id<'quizzes'>;

    // Step 3: Get business profile for prompt generation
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

    // Step 4: Build prompt for question generation
    const { createOnboardingQuizPrompt } = await import('./prompts');
    const prompt = createOnboardingQuizPrompt({
      businessName: profile.name,
      businessSummary: profile.summary,
      businessResearch: profile.research ?? '',
      specialRequests: args.specialRequests,
    });

    // Step 5: Schedule parallel generation (questions + welcome + results)
    const jobId = (await ctx.scheduler.runAfter(0, api.quizzes.actions.generateQuiz, {
      userId,
      businessProfileId: args.businessProfileId,
      quizId,
      prompt,
      title: metadata.title,
      purpose: metadata.purpose,
    })) as Id<'_scheduled_functions'>;

    // Step 6: Store the creation job ID on the quiz and track on user
    await ctx.runMutation(internal.onboarding.actions.updateQuizCreationJobId, {
      userId,
      quizId,
      jobId,
    });

    return { quizId, jobId };
  },
});
