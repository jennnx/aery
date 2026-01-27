import type { OpenRouterProviderOptions } from '@aery/ai';
import { AnswerSchema, DEFAULT_RESULTS_MODEL, type ResultsModel } from '@aery/types';
import { streamText } from 'ai';
import { zid } from 'convex-helpers/server/zod';
import z from 'zod';
import { api, internal } from '../_generated/api';
import { httpAction } from '../_generated/server';
import { ai, rag } from '../lib/ai';
import {
  formatKnowledgeSnippets,
  DEFAULT_CONTEXT as KNOWLEDGE_CONTEXT_WINDOW,
  DEFAULT_MIN_SCORE as KNOWLEDGE_MIN_SCORE,
  DEFAULT_LIMIT as KNOWLEDGE_RESULT_LIMIT,
  PROMPT_SNIPPET_LIMIT,
  renderKnowledgeContextBlock,
} from '../quizzes/editor/rag_context';
import { getHttpUserOrNull } from '../users/permissions';
import { corsResponse } from '../utils/cors';
import {
  buildQuestionAnswerLines,
  buildResultsRuntimeSystemPrompt,
  buildResultsUserPrompt,
  buildSimpleResultsRuntimeSystemPrompt,
  getStaticRuntimePolicy,
  getStaticSimpleRuntimePolicy,
} from './prompts';
import type { ResultsRuntimeContext } from './queries';

/**
 * Returns provider options based on the model.
 * - GPT_5_2 uses low reasoning effort
 * - GROK_4_1_FAST uses high reasoning effort
 * - Other models omit providerOptions entirely
 */
function getProviderOptionsForModel(
  modelName: ResultsModel
): { openrouter: OpenRouterProviderOptions } | undefined {
  if (modelName === 'GPT_5_2' || modelName === 'GEMINI_3_PRO') {
    return {
      openrouter: {
        reasoning: {
          effort: 'low',
          enabled: true,
        },
      } satisfies OpenRouterProviderOptions,
    };
  }

  if (modelName === 'GROK_4_1_FAST') {
    return {
      openrouter: {
        reasoning: {
          effort: 'high',
          enabled: true,
        },
      } satisfies OpenRouterProviderOptions,
    };
  }

  return undefined;
}

const PreviewRequestBodySchema = z.object({
  quizId: zid('quizzes'),
  answers: z.array(z.union([AnswerSchema, z.null()])),
});

const RuntimeRequestBodySchema = z.object({
  releaseId: zid('quizReleases'),
  answers: z.array(z.union([AnswerSchema, z.null()])),
  sessionId: zid('quizSessions').optional().nullable(),
});

/**
 * Streams quiz result generation for the preview flow.
 *
 * This endpoint:
 * 1. Authenticates the user and validates quiz ownership
 * 2. Loads context from the quiz draft
 * 3. Optionally loads RAG knowledge context
 * 4. Streams the LLM response with reasoning enabled
 *
 * The client is responsible for:
 * - Accumulating reasoning and text parts
 * - Calling compileMdxForResult after streaming completes
 * - Calling lead scoring action after streaming completes
 */
export const streamResultPreview = httpAction(async (ctx, request) => {
  // Auth check
  const user = await getHttpUserOrNull(ctx);
  if (!user) {
    return corsResponse('Unauthorized', 401, request);
  }

  // Parse and validate request body
  let body: z.infer<typeof PreviewRequestBodySchema>;
  try {
    const rawBody = await request.json();
    body = PreviewRequestBodySchema.parse(rawBody);
  } catch {
    return corsResponse('Invalid request body', 400, request);
  }

  const { quizId, answers } = body;

  // Load context via query (auth + ownership validated in query)
  let context: ResultsRuntimeContext;
  try {
    context = await ctx.runQuery(api.runtime.queries.getResultsPreviewContext, {
      quizId,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load context';
    return corsResponse(message, 400, request);
  }

  const isSimpleMode = context.resultsMode === 'simple';

  // Skip RAG for simple mode (no knowledge context)
  let knowledgeContext: string | null = null;
  if (!isSimpleMode) {
    try {
      const trimmedNamespace = context.knowledgeNamespace.trim();
      if (trimmedNamespace.length > 0) {
        const ragQuery = buildQuestionAnswerLines({ questions: context.questions }, answers, {
          forRAG: true,
        });
        const trimmedQuery = ragQuery.trim();

        if (trimmedQuery.length > 0) {
          const { results, entries } = await rag.search(ctx, {
            namespace: trimmedNamespace,
            query: trimmedQuery,
            limit: KNOWLEDGE_RESULT_LIMIT,
            vectorScoreThreshold: KNOWLEDGE_MIN_SCORE,
            chunkContext: KNOWLEDGE_CONTEXT_WINDOW,
          });

          if (entries && entries.length > 0) {
            const snippets = formatKnowledgeSnippets({ entries, results }).slice(
              0,
              PROMPT_SNIPPET_LIMIT
            );
            if (snippets.length > 0) {
              knowledgeContext = renderKnowledgeContextBlock(snippets);
            }
          }
        }
      }
    } catch {
      // Ignore RAG errors, proceed without knowledge context
    }
  }

  // Build prompts based on mode
  const userMessage = buildResultsUserPrompt({
    questions: context.questions,
    answers,
    knowledgeContext,
  });

  const staticSystem = isSimpleMode ? getStaticSimpleRuntimePolicy() : getStaticRuntimePolicy();

  const dynamicSystem = isSimpleMode
    ? buildSimpleResultsRuntimeSystemPrompt({
        title: context.quizTitle,
        purpose: context.quizPurpose,
        businessSummary: context.businessSummary,
        customInstructions: context.customInstructions,
        links: context.links,
      })
    : buildResultsRuntimeSystemPrompt({
        title: context.quizTitle,
        purpose: context.quizPurpose,
        businessSummary: context.businessSummary,
        outputInstructions: context.outputInstructions,
        customInstructions: context.customInstructions,
        links: context.links,
        images: context.images,
      });

  // Get model from context with fallback to default
  const modelName = context.resultsModel ?? DEFAULT_RESULTS_MODEL;
  const baseProviderOptions = getProviderOptionsForModel(modelName);

  // Lower temperature for simple mode (more focused)
  const temperature = isSimpleMode ? 0.4 : 0.6;

  // Stream the result with reasoning enabled
  const responseStream = streamText({
    model: ai.model(modelName),
    messages: [
      { role: 'system' as const, content: staticSystem },
      { role: 'system' as const, content: dynamicSystem },
      { role: 'user' as const, content: userMessage },
    ],
    temperature,
    providerOptions: baseProviderOptions
      ? {
          openrouter: {
            ...baseProviderOptions.openrouter,
            user: user.workosUserId,
          } satisfies OpenRouterProviderOptions,
        }
      : {
          openrouter: {
            user: user.workosUserId,
          } satisfies OpenRouterProviderOptions,
        },
  }).toUIMessageStreamResponse();

  return corsResponse({
    body: responseStream.body,
    status: responseStream.status,
    request,
    initialHeaders: responseStream.headers,
  });
});

/**
 * Streams quiz result generation for the public runtime flow (hosted/embed).
 *
 * This endpoint:
 * 1. No authentication required (public)
 * 2. Loads context from the quiz release
 * 3. Optionally loads RAG knowledge context
 * 4. Streams the LLM response with reasoning enabled
 *
 * The client is responsible for:
 * - Accumulating reasoning and text parts
 * - Calling compileMdxForResult after streaming completes
 * - Calling storeSubmission after streaming completes
 */
export const streamResultRuntime = httpAction(async (ctx, request) => {
  // Parse and validate request body
  let body: z.infer<typeof RuntimeRequestBodySchema>;
  try {
    const rawBody = await request.json();
    body = RuntimeRequestBodySchema.parse(rawBody);
  } catch {
    return corsResponse('Invalid request body', 400, request);
  }

  const { releaseId, answers, sessionId } = body;

  // Load context via query (no auth required for runtime)
  let context: ResultsRuntimeContext;
  try {
    context = await ctx.runQuery(api.runtime.queries.getResultsRuntimeContext, {
      releaseId,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load context';
    return corsResponse(message, 400, request);
  }

  const isSimpleMode = context.resultsMode === 'simple';

  // Skip RAG for simple mode (no knowledge context)
  let knowledgeContext: string | null = null;
  if (!isSimpleMode) {
    try {
      const trimmedNamespace = context.knowledgeNamespace.trim();
      if (trimmedNamespace.length > 0) {
        const ragQuery = buildQuestionAnswerLines({ questions: context.questions }, answers, {
          forRAG: true,
        });
        const trimmedQuery = ragQuery.trim();

        if (trimmedQuery.length > 0) {
          const { results, entries } = await rag.search(ctx, {
            namespace: trimmedNamespace,
            query: trimmedQuery,
            limit: KNOWLEDGE_RESULT_LIMIT,
            vectorScoreThreshold: KNOWLEDGE_MIN_SCORE,
            chunkContext: KNOWLEDGE_CONTEXT_WINDOW,
          });

          if (entries && entries.length > 0) {
            const snippets = formatKnowledgeSnippets({ entries, results }).slice(
              0,
              PROMPT_SNIPPET_LIMIT
            );
            if (snippets.length > 0) {
              knowledgeContext = renderKnowledgeContextBlock(snippets);
            }
          }
        }
      }
    } catch {
      // Ignore RAG errors, proceed without knowledge context
    }
  }

  // Build prompts based on mode
  const userMessage = buildResultsUserPrompt({
    questions: context.questions,
    answers,
    knowledgeContext,
  });

  const staticSystem = isSimpleMode ? getStaticSimpleRuntimePolicy() : getStaticRuntimePolicy();

  const dynamicSystem = isSimpleMode
    ? buildSimpleResultsRuntimeSystemPrompt({
        title: context.quizTitle,
        purpose: context.quizPurpose,
        businessSummary: context.businessSummary,
        customInstructions: context.customInstructions,
        links: context.links,
      })
    : buildResultsRuntimeSystemPrompt({
        title: context.quizTitle,
        purpose: context.quizPurpose,
        businessSummary: context.businessSummary,
        outputInstructions: context.outputInstructions,
        customInstructions: context.customInstructions,
        links: context.links,
        images: context.images,
      });

  // Get model from context with fallback to default
  const modelName = context.resultsModel ?? DEFAULT_RESULTS_MODEL;

  // Track generation time for analytics
  const startMs = Date.now();

  // Lower temperature for simple mode (more focused)
  const temperature = isSimpleMode ? 0.4 : 0.6;

  // Stream the result with reasoning enabled
  const responseStream = streamText({
    model: ai.model(modelName),
    messages: [
      { role: 'system' as const, content: staticSystem },
      { role: 'system' as const, content: dynamicSystem },
      { role: 'user' as const, content: userMessage },
    ],
    temperature,
    providerOptions: getProviderOptionsForModel(modelName),
    onFinish: async () => {
      // Best-effort: update session resultGenerationMs if provided
      if (sessionId) {
        try {
          const ms = Math.max(0, Date.now() - startMs);
          await ctx.runMutation(internal.runtime.mutations._internalMarkGenerationMs, {
            sessionId,
            ms,
          });
        } catch {
          // ignore
        }
      }
    },
  }).toUIMessageStreamResponse();

  return corsResponse({
    body: responseStream.body,
    status: responseStream.status,
    request,
    initialHeaders: responseStream.headers,
  });
});
