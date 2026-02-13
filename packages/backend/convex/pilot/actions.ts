/**
 * Pilot Prospect Generation Action
 *
 * Orchestrates quiz generation for pilot prospects.
 * Follows the same pattern as admin/actions.ts.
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
 * Generate a quiz for a pilot prospect.
 *
 * Orchestrates the entire flow:
 * 1. Verify admin access
 * 2. Update status → researching
 * 3. Create business profile
 * 4. Run AI business research
 * 5. Save research to profile
 * 6. Update status → generating_questions
 * 7. Create quiz
 * 8. Generate quiz content in parallel
 * 9. Update status → finalizing
 * 10. Finalize quiz
 * 11. Update status → publishing
 * 12. Auto-publish quiz
 * 13. Update prospect with quiz info, status → completed
 */
export const generatePilotQuiz = zAction({
  args: {
    prospectId: zid('pilotProspects'),
    companyName: z.string(),
    companyUrl: z.string().url(),
    quizTitle: z.string().min(1),
    quizDescription: z.string().optional(),
    category: z.enum(['saas', 'e-commerce', 'services', 'other']).default('saas'),
  },
  handler: async (ctx, args) => {
    // Step 1: Verify admin access
    const identity = await ctx.auth.getUserIdentity();
    if (!identity?.email || !isAdminEmail(identity.email)) {
      throw new Error('Forbidden: Admin access required');
    }
    const userId = identity.subject;
    const description = args.quizDescription || args.quizTitle;

    try {
      // Step 2: Update status → researching
      await ctx.runMutation(internal.pilot.mutations.updateGenerationStatus, {
        prospectId: args.prospectId,
        status: 'researching',
      });

      // Step 3: Create business profile
      const businessProfileId: Id<'businessProfiles'> = await ctx.runMutation(
        internal.admin.mutations.createBusinessProfile,
        {
          userId,
          name: args.companyName,
          websiteUrl: args.companyUrl,
        }
      );

      // Step 4: Run AI business research
      const researchPrompt = buildBusinessProfilePrompt(
        args.companyName,
        args.companyUrl,
        args.category as Categories[number],
        description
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

      // Generate summary AND extract business name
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

      // Step 5: Save research to profile
      await ctx.runMutation(internal.businessProfiles.mutations.saveBusinessResearchAndSummary, {
        userId,
        businessProfileId,
        name: businessName,
        websiteUrl: args.companyUrl,
        research,
        summary: summaryResult.summary,
      });

      // Update prospect with businessProfileId
      await ctx.runMutation(internal.pilot.mutations.updateGenerationStatus, {
        prospectId: args.prospectId,
        status: 'generating_questions',
        businessProfileId,
      });

      // Step 7: Create quiz (using marketing mutation which skips billing)
      const quizId: Id<'quizzes'> = await ctx.runMutation(
        internal.marketing.mutations._createMarketingQuiz,
        {
          userId,
          businessProfileId,
          title: args.quizTitle,
          purpose: description,
        }
      );

      // Step 8: Generate quiz content in parallel
      const quizPrompt = buildYesIdeaPrompt({
        businessName,
        title: args.quizTitle,
        purpose: description,
        fullDescription: description,
        userRequests: '',
      });

      const [questions, welcomeResult, outputInstructions, links] = await Promise.all([
        generateQuestionsFromPrompt(quizPrompt),
        generateWelcomeScreen({
          title: args.quizTitle,
          purpose: description,
          businessSummary: summaryResult.summary,
        }),
        generateOutputInstructions({
          title: args.quizTitle,
          purpose: description,
          businessResearch: research,
        }),
        Promise.resolve(generateLinksArray(businessName, args.companyUrl)),
      ]);

      // Add Pexels image to welcome screen
      const welcome = await addPexelsImageToWelcome(
        welcomeResult.welcome,
        welcomeResult.imageSearchTerm
      );

      // Step 9: Update status → finalizing
      await ctx.runMutation(internal.pilot.mutations.updateGenerationStatus, {
        prospectId: args.prospectId,
        status: 'finalizing',
        quizId,
      });

      // Step 10: Finalize quiz
      await ctx.runMutation(internal.marketing.mutations._finalizeMarketingQuiz, {
        userId,
        quizId,
        questions,
        welcome,
        outputInstructions,
        links,
      });

      // Step 11: Update status → publishing
      await ctx.runMutation(internal.pilot.mutations.updateGenerationStatus, {
        prospectId: args.prospectId,
        status: 'publishing',
      });

      // Step 12: Auto-publish
      const publishResult = await ctx.runMutation(
        internal.marketing.mutations._publishMarketingDraft,
        { quizId, userId }
      );

      if (!publishResult.ok) {
        throw new Error(`Publish failed: ${publishResult.code}`);
      }

      // Step 13: Get the quiz slug and update prospect
      const quiz = await ctx.runQuery(internal.marketing.mutations._getMarketingQuiz, { quizId });

      await ctx.runMutation(internal.pilot.mutations.updateGenerationStatus, {
        prospectId: args.prospectId,
        status: 'completed',
        quizId,
        quizSlug: quiz?.slug,
      });
    } catch (error) {
      await ctx.runMutation(internal.pilot.mutations.updateGenerationStatus, {
        prospectId: args.prospectId,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  },
});
