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
import { generateObject, generateText } from 'ai';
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
import {
  buildLeadProcessingPrompt,
  buildPromptForMDXAgent,
  buildResultsRuntimeSystem,
} from './prompts';
import type { ResultsRuntimeContext } from './queries';
import { LeadProcessingOutputSchema, PreviewResultWithLeadSchema } from './types';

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
  context: ResultsRuntimeContext,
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

/**
 * Converts plain Markdown to MDX format using block components.
 * Retries up to 3 times on failure.
 */
async function convertMarkdownToMDX(params: {
  markdown: string;
  customInstructions: string;
}): Promise<string> {
  const { markdown, customInstructions } = params;

  const system = buildPromptForMDXAgent({ customInstructions });

  const MdxConversionSchema = z.object({
    mdx: z
      .string()
      .describe('Fully-valid MDX string of the embellished report with block components'),
  });

  let lastError: Error | null = null;
  const maxRetries = 3;

  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    try {
      const { object } = await generateObject({
        model: ai.defaultModel(),
        schema: MdxConversionSchema,
        system,
        prompt: `Convert the following Markdown content to MDX format:\n\n${markdown}`,
        temperature: 0.15,
        providerOptions: {
          openrouter: {
            reasoning: {
              effort: 'medium',
              enabled: true,
            },
          } satisfies OpenRouterProviderOptions,
        },
      });

      const mdxContent = (object.mdx ?? '').trim();
      if (mdxContent.length > 0) {
        return mdxContent;
      }

      throw new Error('Empty response from MDX conversion');
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt < maxRetries) {
        // Wait briefly before retry (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, attempt * 500));
      }
    }
  }

  // If all retries failed, throw the last error
  throw new Error(
    `Failed to convert Markdown to MDX after ${maxRetries} attempts: ${lastError?.message ?? 'Unknown error'}`
  );
}

/**
 * Shared helper that generates result content from context and answers using a two-tier approach.
 * Tier 1: Generate plain Markdown (with full context, reasoning high)
 * Tier 2: Convert Markdown to MDX (with block components, reasoning low)
 *
 * Used by both public runtime and authenticated preview actions.
 */
async function generateResultContent(params: {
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

  // Tier 1: Generate plain Markdown (no MDX awareness)
  const system = buildResultsRuntimeSystem({
    title: context.quizTitle,
    purpose: context.quizPurpose,
    businessSummary: context.businessSummary,
    resultsPrompt: context.resultsPrompt,
    customInstructions: context.customInstructions,
    links: context.links,
    images: context.images,
    knowledgeContext,
  });

  const { text: markdown } = await generateText({
    model: ai.model('GROK_4_FAST'),
    system,
    prompt,
    temperature: 0.7,
    providerOptions: {
      openrouter: {
        reasoning: {
          effort: 'high',
          enabled: true,
        },
      } satisfies OpenRouterProviderOptions,
    },
  });

  const plainMarkdown = (markdown ?? '').trim();

  // Tier 2: Convert Markdown to MDX
  const mdxContent = await convertMarkdownToMDX({
    markdown: plainMarkdown,
    customInstructions: context.customInstructions,
  });

  // Compile MDX to executable code for client-side rendering
  const code = String(await compile(mdxContent, { outputFormat: 'function-body' }));

  return { content: mdxContent, code };
}

/**
 * Generates both personalized quiz result AND lead scoring data using a two-tier approach.
 * Tier 1: Generate plain Markdown + lead score/notes (with full context, reasoning high)
 * Tier 2: Convert Markdown to MDX (with block components, reasoning low)
 *
 * Used exclusively for preview flow to return both result content and lead data.
 */
async function generatePreviewResultWithLead(params: {
  ctx: ActionCtx;
  context: ResultsRuntimeContext;
  answers: Array<z.infer<typeof AnswerSchema> | null>;
}): Promise<{ content: string; code: string; leadScore: number | string; notes: string | null }> {
  const { ctx, context, answers } = params;

  const promptBase = buildQuestionAnswerLines(context, answers);

  const knowledgeContext = await loadKnowledgeContextBlock(ctx, {
    namespace: context.knowledgeNamespace,
    context,
    answers,
  });

  // Build the results generation system prompt (Tier 1 - plain Markdown)
  const resultsSystem = buildResultsRuntimeSystem({
    title: context.quizTitle,
    purpose: context.quizPurpose,
    businessSummary: context.businessSummary,
    resultsPrompt: context.resultsPrompt,
    customInstructions: context.customInstructions,
    links: context.links,
    images: context.images,
    knowledgeContext,
  });

  // Get lead processing instructions
  const leadInstructions =
    context.leadScoringConfig.mode === 'custom' ? context.leadScoringConfig.prompt : null;

  // Build combined system prompt for Tier 1 (MD + lead scoring)
  const combinedSystem = `${resultsSystem}

---

IMPORTANT: After generating the personalized result, you must ALSO score this lead.

${buildLeadProcessingPrompt({
  leadProcessingInstructions: leadInstructions,
  businessSummary: context.businessSummary,
  quizPurpose: context.quizPurpose,
})}`;

  const prompt = `${promptBase}

Generate TWO things:
1. A personalized quiz result (plain markdown format) based on the result generation instructions above
2. Lead scoring data (leadScore and optional notes) based on the lead processing instructions above`;

  // Tier 1: Generate plain Markdown + lead score/notes
  const { object } = await generateObject({
    model: ai.model('GROK_4_FAST'),
    schema: PreviewResultWithLeadSchema,
    system: combinedSystem,
    prompt,
    temperature: 0.7,
    providerOptions: {
      openrouter: {
        reasoning: {
          effort: 'medium',
          enabled: true,
        },
      } satisfies OpenRouterProviderOptions,
    },
  });

  const plainMarkdown = (object.result ?? '').trim();

  // Tier 2: Convert Markdown to MDX with retry on compilation failure
  let mdxContent: string | null = null;
  let code: string | null = null;
  let lastCompileError: Error | null = null;
  const maxRetries = 3;

  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    try {
      mdxContent = await convertMarkdownToMDX({
        markdown: plainMarkdown,
        customInstructions: context.customInstructions,
      });

      // Compile MDX to executable code for client-side rendering
      code = String(await compile(mdxContent, { outputFormat: 'function-body' }));

      // If compilation succeeded, break out of retry loop
      break;
    } catch (error) {
      lastCompileError = error instanceof Error ? error : new Error(String(error));
      if (attempt < maxRetries) {
        // Wait briefly before retry
        await new Promise(resolve => setTimeout(resolve, attempt * 500));
      } else {
        // If all retries failed, throw with helpful error message
        throw new Error(
          `Failed to compile MDX after ${maxRetries} attempts. The generated MDX contains invalid syntax (likely a component or prop name starting with a number). ${lastCompileError?.message ?? 'Unknown error'}`
        );
      }
    }
  }

  if (!mdxContent || !code) {
    throw new Error(
      `Failed to generate MDX content after ${maxRetries} attempts. ${lastCompileError?.message ?? 'Unknown error'}`
    );
  }

  return {
    content: mdxContent,
    code,
    leadScore: object.leadScore,
    notes: object.notes ?? null,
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
    const result = await generateResultContent({ ctx, context, answers: args.answers });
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
 * in a single AI call to avoid consuming additional credits.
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

    const customScoringPrompt =
      data.leadScoringConfig?.mode === 'custom' ? data.leadScoringConfig.prompt : null;

    // Step 1: Prepare and package data / args
    const system = buildLeadProcessingPrompt({
      leadProcessingInstructions: customScoringPrompt,
      businessSummary: data.businessProfileSummary,
      quizPurpose: data.quizPurpose,
    });

    // Step 2: Format Q&A using the same pattern as generateResultContent
    const questionBlocks: string[] = [];
    for (let i = 0; i < data.questions.length; i += 1) {
      const qUnknown = data.questions[i];
      const parsed = QuestionReleaseSchema.safeParse(qUnknown);
      if (!parsed.success) continue;
      const q = parsed.data;
      const a = i < data.answers.length ? data.answers[i] : undefined;
      questionBlocks.push(`<question_${i + 1}>
${renderHumanReadableQuestion(q, i)}

User answered:
${renderHumanReadableAnswer(a, q)}
</question_${i + 1}>`);
    }
    const formattedQandA = `These are the questions and answers from this session:

${questionBlocks.join('\n\n')}`;

    // Step 3: Query LLM
    const response = await generateObject({
      system,
      model: ai.defaultModel(),
      temperature: 0.2,
      schema: LeadProcessingOutputSchema,
      messages: [
        {
          role: 'user',
          content: formattedQandA,
        },
      ],
    });

    // Step 4: Save Lead Data
    await ctx.runMutation(internal.runtime.mutations._internalSaveLeadData, {
      submissionId,
      leadData: response.object,
    });
  },
});
