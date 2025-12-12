/**
 * Admin Quiz Generation Action
 *
 * Main orchestrating action for the admin quiz generation flow.
 * This action:
 * 1. Creates a business profile
 * 2. Runs AI-powered business research
 * 3. Creates a quiz with AI-generated content
 * 4. Updates progress at each step for real-time UI feedback
 */

import type { OpenRouterProviderOptions } from '@aery/ai';
import { generateObject, generateText, stepCountIs } from 'ai';
import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { internal } from '../_generated/api';
import type { Id } from '../_generated/dataModel';
import type { Categories } from '../businessProfiles/prompts';
import {
  buildBusinessProfilePrompt,
  summarizeBusinessResearchPrompt,
} from '../businessProfiles/prompts';
import { ai, tools } from '../lib/ai';
import {
  addPexelsImageToWelcome,
  generateLinksArray,
  generateOutputInstructions,
  generateQuestionsFromPrompt,
  generateWelcomeScreen,
} from '../quizzes/generation_helpers';
import { buildYesIdeaPrompt } from '../quizzes/prompts';
import { isAdminEmail } from '../users/permissions';
import { zAction } from '../utils/zod';

/**
 * Main admin quiz generation action.
 *
 * Orchestrates the entire flow:
 * 1. Verify admin access
 * 2. Create job with status 'researching'
 * 3. Create business profile
 * 4. Run AI business research with powerful model
 * 5. Save research to profile
 * 6. Update status to 'generating_questions'
 * 7. Create quiz
 * 8. Generate quiz content in parallel
 * 9. Update status to 'finalizing'
 * 10. Finalize quiz (no billing)
 * 11. Update status to 'completed'
 */
export const adminGenerateQuiz = zAction({
  args: {
    businessUrl: z.string().url(),
    title: z.string().min(1),
    description: z.string().min(1),
    category: z.enum(['saas', 'e-commerce', 'services', 'other']),
    jobId: zid('adminGenerationJobs').optional(),
  },
  handler: async (
    ctx,
    args
  ): Promise<{ jobId: Id<'adminGenerationJobs'>; quizId: Id<'quizzes'> }> => {
    // Step 1: Verify admin access
    const identity = await ctx.auth.getUserIdentity();
    if (!identity?.email || !isAdminEmail(identity.email)) {
      throw new Error('Forbidden: Admin access required');
    }
    const userId = identity.subject;

    // Step 2: Create job with status 'researching' (if not provided)
    let jobId = args.jobId;
    if (!jobId) {
      jobId = await ctx.runMutation(internal.admin.mutations.createJob, {
        userId,
        businessUrl: args.businessUrl,
        title: args.title,
        description: args.description,
        category: args.category,
      });
    }

    try {
      // Step 3: Create business profile
      const businessProfileId = await ctx.runMutation(
        internal.admin.mutations.createBusinessProfile,
        {
          userId,
          name: args.title,
          websiteUrl: args.businessUrl,
        }
      );

      // Step 4: Run AI business research with powerful model
      const researchPrompt = buildBusinessProfilePrompt(
        args.title,
        args.businessUrl,
        args.category as Categories[number],
        args.description
      );

      const { text: research } = await generateText({
        model: ai.model('GPT_5_2'),
        prompt: researchPrompt,
        providerOptions: {
          openrouter: {
            user: userId,
            reasoning: {
              effort: 'low',
              enabled: true,
            },
          } satisfies OpenRouterProviderOptions,
        },
        toolChoice: 'auto',
        tools,
        stopWhen: stepCountIs(10),
      });

      if (!research) {
        throw new Error('Business research failed to generate');
      }

      // Generate 2-sentence summary AND extract business name
      const { object: summaryResult } = await generateObject({
        model: ai.model('GPT_OSS_120B'),
        prompt: `${summarizeBusinessResearchPrompt(research)}

Also extract the official business/company name from the research.`,
        schema: z.object({
          summary: z.string(),
          businessName: z.string().describe('The official name of the business/company'),
        }),
      });

      const businessName = summaryResult.businessName;

      // Step 5: Save research to profile with the correct business name
      await ctx.runMutation(internal.businessProfiles.mutations.saveBusinessResearchAndSummary, {
        userId,
        businessProfileId,
        name: businessName,
        websiteUrl: args.businessUrl,
        research,
        summary: summaryResult.summary,
      });

      // Step 6: Update status to 'generating_questions'
      await ctx.runMutation(internal.admin.mutations.updateJobStatus, {
        jobId,
        status: 'generating_questions',
        businessProfileId,
      });

      // Step 7: Create quiz (using marketing mutation which skips billing)
      const quizId: Id<'quizzes'> = await ctx.runMutation(
        internal.marketing.mutations._createMarketingQuiz,
        {
          userId,
          businessProfileId,
          title: args.title,
          purpose: args.description,
        }
      );

      // Update job with quiz ID
      await ctx.runMutation(internal.admin.mutations.updateJobStatus, {
        jobId,
        status: 'generating_questions',
        quizId,
      });

      // Step 8: Generate quiz content in parallel
      const quizPrompt = buildYesIdeaPrompt({
        businessName,
        title: args.title,
        purpose: args.description,
        fullDescription: args.description,
        userRequests: '',
      });

      const [questions, welcomeResult, outputInstructions, links] = await Promise.all([
        generateQuestionsFromPrompt(quizPrompt),
        generateWelcomeScreen({
          title: args.title,
          purpose: args.description,
          businessSummary: summaryResult.summary,
        }),
        generateOutputInstructions({
          title: args.title,
          purpose: args.description,
          businessResearch: research,
        }),
        Promise.resolve(generateLinksArray(businessName, args.businessUrl)),
      ]);

      // Add Pexels image to welcome screen
      const welcome = await addPexelsImageToWelcome(
        welcomeResult.welcome,
        welcomeResult.imageSearchTerm
      );

      // Step 9: Update status to 'finalizing'
      await ctx.runMutation(internal.admin.mutations.updateJobStatus, {
        jobId,
        status: 'finalizing',
      });

      // Step 10: Finalize quiz (using marketing mutation which skips billing)
      await ctx.runMutation(internal.marketing.mutations._finalizeMarketingQuiz, {
        userId,
        quizId,
        questions,
        welcome,
        outputInstructions,
        links,
      });

      // Step 11: Update status to 'completed'
      await ctx.runMutation(internal.admin.mutations.updateJobStatus, {
        jobId,
        status: 'completed',
      });

      return { jobId, quizId };
    } catch (error) {
      // Update job to failed status
      await ctx.runMutation(internal.admin.mutations.updateJobStatus, {
        jobId,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  },
});
