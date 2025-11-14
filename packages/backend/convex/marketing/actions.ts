/**
 * Marketing Material Generation
 *
 * Internal actions for generating complete quiz marketing materials for prospects.
 * This is used for sales demos - we can show prospects a fully working quiz
 * generated for their business in under 2 minutes.
 *
 * Key differences from normal quiz creation:
 * - No credit consumption
 * - No CRM syncing for leads
 * - Runs as a single atomic operation
 * - Returns hosted quiz URL immediately
 */

import { generateObject, generateText, stepCountIs } from 'ai';
import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { api, internal } from '../_generated/api';
import type { Id } from '../_generated/dataModel';
import { ai, tools } from '../lib/ai';
import { env } from '../lib/env';
import {
  addPexelsImageToWelcome,
  generateLinksArray,
  generateOutputInstructions,
  generateQuestionsFromPrompt,
  generateWelcomeScreen,
  validateBusinessProfile,
} from '../quizzes/generation_helpers';
import { zInternalAction } from '../utils/zod';

// ============================================================================
// TYPES & SCHEMAS
// ============================================================================

/**
 * Schema for quiz metadata generation
 */
const QuizMetadataSchema = z.object({
  title: z.string().min(5).max(160),
  purpose: z.string().min(10).max(400),
});

// ============================================================================
// MAIN MARKETING GENERATION ACTION
// ============================================================================

/**
 * Generate complete marketing quiz for a prospect business.
 *
 * This is the main entry point for creating demo quizzes for sales prospects.
 * It performs the entire flow end-to-end:
 * 1. Research the business in depth
 * 2. Create business profile
 * 3. Generate quiz idea/metadata
 * 4. Create full quiz with AI
 * 5. Publish and activate release
 * 6. Return hosted quiz URL
 *
 * @param businessName - Name of the prospect's business
 * @param businessUrl - Website URL of the prospect's business
 * @param userId - WorkOS user ID (admin account that will own this)
 * @returns Hosted quiz URL and IDs for tracking
 */
export const generateMarketingQuiz = zInternalAction({
  args: {
    businessName: z.string().min(1).max(200),
    businessUrl: z.string().url(),
    userId: z.string(), // WorkOS user ID - must be passed since this is internal
  },
  returns: z.object({
    hostedUrl: z.string(),
    quizId: zid('quizzes'),
    businessProfileId: zid('businessProfiles'),
    releaseId: zid('quizReleases'),
  }),
  handler: async (
    ctx,
    args
  ): Promise<{
    hostedUrl: string;
    quizId: Id<'quizzes'>;
    businessProfileId: Id<'businessProfiles'>;
    releaseId: Id<'quizReleases'>;
  }> => {
    console.log(`[Marketing] Starting quiz generation for ${args.businessName}`);

    // ========================================================================
    // STEP 1: Business Profiling
    // ========================================================================
    console.log('[Marketing] Step 1/5: Running business profiling...');

    const profilingResult = await generateBusinessProfile({
      businessName: args.businessName,
      businessUrl: args.businessUrl,
      userId: args.userId,
    });

    console.log('[Marketing] Business profiling complete');

    // ========================================================================
    // STEP 2: Save Business Profile
    // ========================================================================
    console.log('[Marketing] Step 2/5: Saving business profile...');

    const businessProfileId = await ctx.runMutation(
      internal.businessProfiles.mutations.saveProfileFromResearch,
      {
        userId: args.userId,
        name: args.businessName,
        websiteUrl: args.businessUrl,
        research: profilingResult.research,
        summary: profilingResult.summary,
      }
    );

    console.log(`[Marketing] Business profile created: ${businessProfileId}`);

    // ========================================================================
    // STEP 3: Generate Quiz Metadata (Title + Purpose)
    // ========================================================================
    console.log('[Marketing] Step 3/5: Generating quiz metadata...');

    const metadata = await generateQuizMetadata({
      businessName: args.businessName,
      businessSummary: profilingResult.summary,
      businessResearch: profilingResult.research,
    });

    console.log(`[Marketing] Quiz metadata: "${metadata.title}"`);

    // ========================================================================
    // STEP 4: Create Quiz and Generate Content
    // ========================================================================
    console.log('[Marketing] Step 4/5: Generating quiz content...');

    // Create minimal quiz with slug
    const quizId = await ctx.runMutation(internal.marketing.mutations._createMarketingQuiz, {
      businessProfileId,
      userId: args.userId,
      title: metadata.title,
      purpose: metadata.purpose,
    });

    // Get business profile for generation context
    const profile = await ctx.runQuery(
      internal.businessProfiles.queries._getBusinessProfileForUser,
      {
        businessProfileId,
        workosUserId: args.userId,
      }
    );

    const validatedProfile = validateBusinessProfile(profile);

    // Build comprehensive prompt for question generation
    const questionPrompt = buildQuestionGenerationPrompt({
      businessName: args.businessName,
      businessSummary: validatedProfile.summary,
      businessResearch: validatedProfile.research,
      quizTitle: metadata.title,
      quizPurpose: metadata.purpose,
    });

    // Generate all quiz components in parallel
    const [questions, welcomeResult, outputInstructions, links] = await Promise.all([
      generateQuestionsFromPrompt(questionPrompt),
      generateWelcomeScreen({
        title: metadata.title,
        purpose: metadata.purpose,
        businessSummary: validatedProfile.summary,
      }),
      generateOutputInstructions({
        title: metadata.title,
        purpose: metadata.purpose,
        businessResearch: validatedProfile.research,
      }),
      Promise.resolve(generateLinksArray(args.businessName, args.businessUrl)),
    ]);

    // Add Pexels image to welcome screen
    const welcome = await addPexelsImageToWelcome(
      welcomeResult.welcome,
      welcomeResult.imageSearchTerm
    );

    console.log(`[Marketing] Generated ${questions.length} questions`);

    // ========================================================================
    // STEP 5: Finalize, Publish, and Activate
    // ========================================================================
    console.log('[Marketing] Step 5/5: Publishing quiz...');

    // Finalize quiz generation by updating the draft (without consuming credits)
    await ctx.runMutation(internal.marketing.mutations._finalizeMarketingQuiz, {
      userId: args.userId,
      quizId,
      questions,
      welcome,
      outputInstructions,
      links,
    });

    // Get the draft to pass expectedUpdatedAt
    const draft = await ctx.runQuery(internal.marketing.mutations._getMarketingDraft, {
      quizId,
    });

    if (!draft) {
      throw new Error('Draft not found after finalization');
    }

    // Publish draft to create release
    const publishResult = await ctx.runMutation(api.quizzes.mutations.publishDraft, {
      quizId,
      expectedUpdatedAt: draft.updatedAt,
    });

    if (!publishResult.ok) {
      throw new Error(`Failed to publish quiz: ${publishResult.message || publishResult.code}`);
    }

    console.log(`[Marketing] Quiz published as version ${publishResult.version}`);

    // ========================================================================
    // STEP 6: Construct and Return Hosted URL
    // ========================================================================

    const quiz = await ctx.runQuery(internal.marketing.mutations._getMarketingQuiz, {
      quizId,
    });

    if (!quiz) {
      throw new Error('Quiz not found after creation');
    }

    const runtimeUrl: string = env.QUIZ_RUNTIME_ORIGIN;
    const hostedUrl: string = `${runtimeUrl}/q/${quiz.slug}`;

    console.log(`[Marketing] ✅ Quiz ready at: ${hostedUrl}`);

    return {
      hostedUrl,
      quizId,
      businessProfileId,
      releaseId: publishResult.releaseId,
    };
  },
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Generate quiz metadata (title and purpose) using AI.
 * This creates an engaging quiz concept based on the business research.
 */
async function generateQuizMetadata(params: {
  businessName: string;
  businessSummary: string;
  businessResearch: string;
}): Promise<{ title: string; purpose: string }> {
  const prompt = `You are a quiz marketing expert helping create an engaging lead-generation quiz.

<business_context>
- Name: ${params.businessName}
- Summary: ${params.businessSummary}
</business_context>

<research>
${params.businessResearch}
</research>

<task>
Your main task is to brainstorm a high-conversion quiz for ${params.businessName}.

There are a few principles that you should stick to when creating lead-gen quizzes:
1) Value first. BIG Value. What **pain** does this business's ICP face? How can we help them learn/fix/diagnose/analyze something they wish to learn more about?
2) What works in this industry? Do we have any idea/knowldge about businesses in the same vertical?
3) Help, not sell: How can we gain the quiz-taker's trust?

The title should be catchy but professional (5-15 words). NOT clickbaity or cheesy
The purpose should explain, in about 3 sentences:
  - What value the quiz-taker gets out of this quiz
  - Any specific questions to include
  - Any other details that are critical to guarantee the best results.
</task>`;

  const { object } = await generateObject({
    model: ai.model('GPT_5_1'),
    prompt,
    schema: QuizMetadataSchema,
  });

  return object;
}

/**
 * Build a comprehensive prompt for question generation.
 * This provides rich context to generate high-quality, targeted questions.
 */
function buildQuestionGenerationPrompt(params: {
  businessName: string;
  businessSummary: string;
  businessResearch: string;
  quizTitle: string;
  quizPurpose: string;
}): string {
  return `Create a lead generation quiz for ${params.businessName}.

Quiz Title: ${params.quizTitle}
Quiz Purpose: ${params.quizPurpose}

Business Summary:
${params.businessSummary}

Detailed Business Research:
${params.businessResearch}

Generate 5-8 strategic questions that:
1. Engage the target audience (based on the business's customers)
2. Qualify leads (identify good-fit prospects)
3. Gather useful information for sales follow-up
4. Build toward personalized results
5. Feel natural and conversational

Question Guidelines:
- Start with easier, engaging questions to build momentum
- Include qualification questions (budget, timeline, needs)
- Mix question types (single choice, multiple choice, text)
- Keep questions clear and specific
- Ensure questions relate to the business's offerings

Make the quiz feel professional, valuable, and on-brand for ${params.businessName}.`;
}

/**
 * Generate business profile with research and summary.
 * This is a simplified version specifically for marketing quiz generation.
 */
async function generateBusinessProfile(params: {
  businessName: string;
  businessUrl: string;
  userId: string;
}): Promise<{ research: string; summary: string }> {
  // Generate research using AI tools
  const prompt = `Research this business thoroughly to understand their offerings, target customers, and value proposition.

Business Name: ${params.businessName}
Website: ${params.businessUrl}

Provide a comprehensive research report covering:
1. What products/services they offer
2. Who their target customers are
3. Their unique value proposition
4. Key competitive advantages
5. Business model and pricing approach
6. Brand voice and positioning
7. Common customer pain points they address
8. Typical customer journey and conversion points

Be thorough and detailed - this research will be used to create a targeted lead generation quiz.`;

  const result = await generateText({
    model: ai.defaultModel(),
    prompt,
    tools,
    toolChoice: 'auto',
    stopWhen: stepCountIs(10),
    providerOptions: {
      openrouter: {
        user: params.userId,
        reasoning: {
          effort: 'medium',
          enabled: true,
        },
      },
    },
  });

  if (!result.text) {
    console.error(result.content);
    throw new Error('Failed to generate business research');
  }

  // Generate summary
  const summaryPrompt = `Summarize this business research in 3-4 sentences. Focus on their core offering, target market, and key differentiators.

Research:
${result.text}

Provide a concise summary that captures the essence of the business.`;

  const { object } = await generateObject({
    model: ai.defaultModel(),
    prompt: summaryPrompt,
    schema: z.object({
      summary: z.string(),
    }),
  });

  return {
    research: result.text,
    summary: object.summary,
  };
}
