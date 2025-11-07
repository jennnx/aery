'use node';

import type { OpenRouterProviderOptions } from '@aery/ai';
import {
  AnswerSchema,
  QuestionReleaseSchema,
  renderHumanReadableAnswer,
  renderHumanReadableQuestion,
  renderQuestionForRAG,
} from '@aery/types';
import { compile } from '@mdx-js/mdx';
import { generateObject, NoObjectGeneratedError } from 'ai';
import { zid } from 'convex-helpers/server/zod';
import z from 'zod';
import { api, internal } from '../_generated/api';
import type { ActionCtx } from '../_generated/server';
import { ai, rag } from '../lib/ai';
import {
  formatKnowledgeSnippets,
  DEFAULT_CONTEXT as KNOWLEDGE_CONTEXT_WINDOW,
  DEFAULT_MIN_SCORE as KNOWLEDGE_MIN_SCORE,
  DEFAULT_LIMIT as KNOWLEDGE_RESULT_LIMIT,
  PROMPT_SNIPPET_LIMIT,
  renderKnowledgeContextBlock,
} from '../quizzes/editor/rag_context';
import { zAction, zInternalAction } from '../utils/zod';
import assembleMdxFromPlan from './assemble';
import { buildLeadProcessingPrompt, buildResultsSingleAgentSystem } from './prompts';
import type { LeadScoringContext, ResultsRuntimeContext } from './queries';
import { LeadProcessingOutputSchema, ResultPlanSchema } from './types';

// ============================================================================
// Quiz Result Generation
// ============================================================================

/**
 * Generates a personalized quiz result by synthesizing the respondent's answers
 * using the author-defined results prompt and business profile context.
 *
 * Args:
 * - resultsString: The author-defined prompt that instructs how to analyze answers
 * - quizTitle: The quiz title for context
 * - quizPurpose: The quiz purpose for context
 * - businessProfileSummary: 3-4 sentence summary of the business (from profiling pipeline)
 * - questions: Array of quiz questions with id, type, and prompt text
 * - answers: Array of respondent answers (may be null, strings, numbers, objects, or arrays)
 *
 * Returns the generated result as Markdown-formatted string.
 */

function buildQuestionAnswerLines(
  context: { questions: unknown[] },
  answers: Array<z.infer<typeof AnswerSchema> | null>,
  forRAG: boolean = false
): string {
  const questionBlocks: string[] = [];

  for (let i = 0; i < context.questions.length; i += 1) {
    const qUnknown = context.questions[i];
    const parsed = QuestionReleaseSchema.safeParse(qUnknown);
    if (!parsed.success) {
      continue;
    }

    const question = parsed.data;
    const answer = i < answers.length ? answers[i] : undefined;

    // Use RAG-specific rendering for RAG queries to avoid diluting search with all options
    const questionText = forRAG
      ? renderQuestionForRAG(question, i)
      : renderHumanReadableQuestion(question, i);

    questionBlocks.push(`<question_${i + 1}>
${questionText}

User answered:
${renderHumanReadableAnswer(answer, question)}
</question_${i + 1}>`);
  }

  return `These are the questions and answers from this session:

${questionBlocks.join('\n\n')}`;
}

async function loadKnowledgeContextBlock(
  ctx: ActionCtx,
  params: {
    namespace: string;
    context: ResultsRuntimeContext;
    answers: Array<z.infer<typeof AnswerSchema> | null>;
  }
): Promise<string | null> {
  const trimmedNamespace = params.namespace.trim();

  if (trimmedNamespace.length === 0) {
    return null;
  }

  // Build RAG-specific query without multiple choice options
  const ragQuery = buildQuestionAnswerLines(params.context, params.answers, true);
  const trimmedQuery = ragQuery.trim();

  if (trimmedQuery.length === 0) {
    return null;
  }

  try {
    const { results, entries } = await rag.search(ctx, {
      namespace: trimmedNamespace,
      query: trimmedQuery,
      limit: KNOWLEDGE_RESULT_LIMIT,
      vectorScoreThreshold: KNOWLEDGE_MIN_SCORE,
      chunkContext: KNOWLEDGE_CONTEXT_WINDOW,
    });

    if (!entries || entries.length === 0) {
      return null;
    }

    const snippets = formatKnowledgeSnippets({ entries, results }).slice(0, PROMPT_SNIPPET_LIMIT);

    if (snippets.length === 0) {
      return null;
    }

    return renderKnowledgeContextBlock(snippets);
  } catch {
    return null;
  }
}

// Removed Markdown→MDX converter in favor of single-agent JSON plan assembly

/**
 * Helper function that generates markdown result content only.
 * Structures the prompt (without lead scoring) and calls the AI to generate
 * the markdown result and block map.
 *
 * Used by both public runtime and authenticated preview actions.
 */
async function generateMarkdownResult(params: {
  ctx: ActionCtx;
  context: ResultsRuntimeContext;
  answers: Array<z.infer<typeof AnswerSchema> | null>;
}): Promise<{ content: string; code: string }> {
  const { ctx, context, answers } = params;

  const prompt = buildQuestionAnswerLines(context, answers);

  const knowledgeContext = await loadKnowledgeContextBlock(ctx, {
    namespace: context.knowledgeNamespace,
    context,
    answers,
  });

  // Build system prompt for markdown generation only (no lead scoring)
  const system = buildResultsSingleAgentSystem({
    title: context.quizTitle,
    purpose: context.quizPurpose,
    businessSummary: context.businessSummary,
    resultsPrompt: context.resultsPrompt,
    customInstructions: context.customInstructions,
    links: context.links,
    images: context.images,
    knowledgeContext,
  });

  let object: z.infer<typeof ResultPlanSchema>;
  try {
    const result = await generateObject({
      model: ai.model('GROK_4_FAST'),
      schema: ResultPlanSchema,
      system,
      prompt,
      temperature: 0.6,
      providerOptions: {
        openrouter: {
          reasoning: {
            effort: 'high',
            enabled: true,
          },
        } satisfies OpenRouterProviderOptions,
      },
    });
    object = result.object;
  } catch (error) {
    if (NoObjectGeneratedError.isInstance(error)) {
      console.error('NoObjectGeneratedError in generateMarkdownResult:', {
        message: error.message,
        text: error.text,
        response: error.response,
        usage: error.usage,
        finishReason: error.finishReason,
        cause: error.cause,
        quizTitle: context.quizTitle,
        quizPurpose: context.quizPurpose,
      });
    }
    throw error;
  }

  // Narrow via schema (even though generateObject validated) to avoid type assertions
  const plan = ResultPlanSchema.parse(object);
  const mdxContent = assembleMdxFromPlan(plan);

  // Compile MDX to executable code for client-side rendering
  const code = String(await compile(mdxContent, { outputFormat: 'function-body' }));

  return { content: mdxContent, code };
}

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
      model: ai.model('GROK_4_FAST'),
      schema: LeadProcessingOutputSchema,
      system,
      prompt,
      temperature: 0.2,
      providerOptions: {
        openrouter: {
          reasoning: {
            effort: 'medium',
            enabled: true,
          },
        } satisfies OpenRouterProviderOptions,
      },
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

/**
 * Generates both personalized quiz result AND lead scoring data by calling
 * two separate AI functions in parallel:
 * - One AI generates markdown result only
 * - Another AI generates lead scoring only
 *
 * Used exclusively for preview flow to return both result content and lead data.
 */
async function generatePreviewResultWithLead(params: {
  ctx: ActionCtx;
  context: ResultsRuntimeContext;
  answers: Array<z.infer<typeof AnswerSchema> | null>;
}): Promise<{ content: string; code: string; leadScore: number | string; notes: string | null }> {
  const { ctx, context, answers } = params;

  // Run both AI calls in parallel
  const [markdownResult, leadScoring] = await Promise.all([
    generateMarkdownResult({ ctx, context, answers }),
    generateLeadScoring({
      ctx,
      context: {
        quizPurpose: context.quizPurpose,
        businessSummary: context.businessSummary,
        questions: context.questions,
        leadScoringConfig: context.leadScoringConfig,
      },
      answers,
    }),
  ]);

  return {
    content: markdownResult.content,
    code: markdownResult.code,
    leadScore: leadScoring.leadScore,
    notes: leadScoring.notes ?? null,
  };
}

export const generateQuizResult = zAction({
  args: {
    releaseId: zid('quizReleases'),
    answers: z.array(z.union([AnswerSchema, z.null()])),
    sessionId: zid('quizSessions').optional(),
  },
  returns: z.object({ content: z.string(), code: z.string() }),
  handler: async (ctx, args): Promise<{ content: string; code: string }> => {
    // Load server-side context via zQuery (ownership validated in query)
    const context: ResultsRuntimeContext = await ctx.runQuery(
      api.runtime.queries.getResultsRuntimeContext,
      {
        releaseId: args.releaseId,
      }
    );

    const t0 = Date.now();
    const result = await generateMarkdownResult({ ctx, context, answers: args.answers });
    const t1 = Date.now();

    // Best-effort: update session resultGenerationMs if provided
    if (args.sessionId) {
      try {
        const ms = Math.max(0, t1 - t0);
        await ctx.runMutation(internal.runtime.mutations._internalMarkGenerationMs, {
          sessionId: args.sessionId,
          ms,
        });
      } catch {
        // ignore
      }
    }

    return result;
  },
});

/**
 * Generates a personalized quiz result from a draft for preview purposes.
 * This action requires authentication and validates quiz ownership.
 * Unlike the public runtime version, this works with quizDrafts and requires
 * the user to be logged in as the quiz owner.
 *
 * IMPORTANT: This action generates BOTH result content AND lead scoring data
 * by calling two separate AI functions in parallel for better context separation.
 */
export const generateQuizResultPreview = zAction({
  args: {
    quizId: zid('quizzes'),
    answers: z.array(z.union([AnswerSchema, z.null()])),
  },
  handler: async (ctx, args) => {
    // Load server-side context via zQuery (auth + ownership validated in query)
    const context: ResultsRuntimeContext = await ctx.runQuery(
      api.runtime.queries.getResultsPreviewContext,
      {
        quizId: args.quizId,
      }
    );

    return generatePreviewResultWithLead({ ctx, context, answers: args.answers });
  },
});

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
