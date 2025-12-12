'use node';

import { AnswerSchema } from '@aery/types';
import { generateObject, NoObjectGeneratedError } from 'ai';
import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { api, internal } from '../_generated/api';
import type { ActionCtx } from '../_generated/server';
import { ai } from '../lib/ai';
import { zAction, zInternalAction } from '../utils/zod';
import { buildLeadProcessingPrompt, buildQuestionAnswerLines } from './prompts';
import type { LeadScoringContext } from './queries';
import { LeadProcessingOutputSchema } from './types';

// ============================================================================
// Lead Scoring
// ============================================================================

/**
 * Helper function that generates lead scoring data only.
 * Structures the prompt (for JUST the lead scoring) and calls the AI
 * to generate the lead scoring results.
 * Used for both the preview flow, and then scheduled in the runtime flow.
 */
async function generateLeadScoring(params: {
  ctx: ActionCtx;
  context: LeadScoringContext;
  answers: Array<z.infer<typeof AnswerSchema> | null>;
}): Promise<z.infer<typeof LeadProcessingOutputSchema>> {
  const { context, answers } = params;

  // Get lead processing instructions
  const leadInstructions =
    context.leadScoringConfig.mode === 'custom' ? context.leadScoringConfig.prompt : null;

  // Build system prompt for lead scoring only
  const system = buildLeadProcessingPrompt({
    leadProcessingInstructions: leadInstructions,
    businessSummary: context.businessSummary,
    quizPurpose: context.quizPurpose,
  });

  // Format Q&A - only needs questions from context
  const prompt = buildQuestionAnswerLines({ questions: context.questions }, answers);

  // Query LLM for lead scoring only
  let object: z.infer<typeof LeadProcessingOutputSchema>;
  try {
    const result = await generateObject({
      model: ai.model('GROK_4_1_FAST'),
      schema: LeadProcessingOutputSchema,
      system,
      prompt,
      temperature: 0.2,
    });
    object = result.object;
  } catch (error) {
    if (NoObjectGeneratedError.isInstance(error)) {
      console.error('NoObjectGeneratedError in generateLeadScoring:', {
        message: error.message,
        text: error.text,
        response: error.response,
        usage: error.usage,
        finishReason: error.finishReason,
        cause: error.cause,
        quizPurpose: context.quizPurpose,
      });
    }
    throw error;
  }

  return object;
}

export const _internalGenerateLead = zInternalAction({
  args: {
    submissionId: zid('submissions'),
  },
  handler: async (ctx, { submissionId }) => {
    const data = await ctx.runQuery(internal.runtime.queries._internalGetSubmissionDetails, {
      submissionId,
    });

    const leadScoringContext: LeadScoringContext = {
      quizPurpose: data.quizPurpose,
      businessSummary: data.businessProfileSummary,
      questions: data.questions,
      leadScoringConfig: data.leadScoringConfig,
    };

    // Use the shared helper function for lead scoring
    const leadData = await generateLeadScoring({
      ctx,
      context: leadScoringContext,
      answers: data.answers,
    });

    // Save Lead Data
    await ctx.runMutation(internal.runtime.mutations._internalSaveLeadData, {
      submissionId,
      leadData,
    });
  },
});

export const generateLeadScoringPreview = zAction({
  args: {
    quizId: zid('quizzes'),
    answers: z.array(z.union([AnswerSchema, z.null()])),
  },
  returns: z.object({
    leadScore: LeadProcessingOutputSchema.shape.leadScore,
    notes: z.union([z.string(), z.null()]),
  }),
  handler: async (ctx, { quizId, answers }) => {
    const context = await ctx.runQuery(api.runtime.queries.getResultsPreviewContext, { quizId });

    const leadScoringContext: LeadScoringContext = {
      quizPurpose: context.quizPurpose,
      businessSummary: context.businessSummary,
      questions: context.questions,
      leadScoringConfig: context.leadScoringConfig,
    };

    const leadData = await generateLeadScoring({ ctx, context: leadScoringContext, answers });
    return { leadScore: leadData.leadScore, notes: leadData.notes ?? null };
  },
});
