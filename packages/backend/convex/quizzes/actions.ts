import {
  DEFAULT_WELCOME_IMAGE_FIT,
  LLMQuestionSchema,
  RESULT_PROMPT_MAX_LENGTH,
  WelcomeScreenBaseSchema,
  WelcomeScreenReleaseSchema,
} from '@aery/types';
import { generateObject, generateText } from 'ai';
import { v } from 'convex/values';
import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { api, internal } from '../_generated/api';
import { action } from '../_generated/server';
import { ai } from '../lib/ai';
import { env } from '../lib/env';
import { zAction } from '../utils/zod';
import { assignQuestionAndOptionIds } from './assign_ids';
import { computeHash } from './editor/lib';
import { convertLLMQuestionsToDraft } from './llm_to_draft';
import {
  buildResultsAuthorPrompt,
  buildWelcomeScreenPrompt,
  quizGenerationSystemPrompt,
} from './prompts';
import { buildResultsSummaryPrompt } from './prompts/results_summary';

export const generateQuiz = action({
  args: {
    userId: v.string(),
    businessProfileId: v.id('businessProfiles'),
    quizId: v.id('quizzes'),
    prompt: v.string(),
    title: v.string(),
    purpose: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const profile = await ctx.runQuery(
      internal.businessProfiles.queries._getBusinessProfileForUser,
      {
        businessProfileId: args.businessProfileId,
        workosUserId: args.userId,
      }
    );
    const businessSummary: string | undefined = profile?.summary ?? undefined;
    const businessResearch: string | undefined = profile?.research ?? undefined;
    if (!businessSummary || businessSummary.trim().length === 0) {
      throw new Error('Business summary unavailable. Complete profiling first.');
    }
    if (!businessResearch || businessResearch.trim().length === 0) {
      throw new Error('Business research unavailable. Complete profiling first.');
    }

    const generateQuestionsFromPrompt = async (rawPrompt: string) => {
      const QuizGenerationSchema = z.object({
        questions: z.array(LLMQuestionSchema),
      });
      const { object } = await generateObject({
        model: ai.defaultModel(),
        system: quizGenerationSystemPrompt,
        prompt: rawPrompt,
        schema: QuizGenerationSchema,
      });
      const conversion = convertLLMQuestionsToDraft((object as { questions: unknown }).questions);
      if (!conversion.ok) {
        throw new Error(`Failed to convert LLM questions: ${conversion.errors.join(', ')}`);
      }
      return assignQuestionAndOptionIds(conversion.questions);
    };

    const llmWelcomeSchema = z.object({
      welcome: WelcomeScreenBaseSchema.pick({
        ctaLabel: true,
        title: true,
        subtitle: true,
      }),
      imageSearchTerm: z.string().trim().min(1).max(60),
    });

    const generateWelcomeScreen = async (params: {
      title: string;
      purpose: string;
      businessSummary: string;
    }) => {
      const prompt = buildWelcomeScreenPrompt(params);
      const { object } = await generateObject({
        model: ai.defaultModel(),
        prompt,
        schema: llmWelcomeSchema,
      });
      const parsed = llmWelcomeSchema.parse(object);
      const welcome = WelcomeScreenReleaseSchema.parse({
        ...parsed.welcome,
        enabled: true,
        layout: 'full',
      } satisfies z.infer<typeof WelcomeScreenReleaseSchema>);
      return {
        welcome,
        imageSearchTerm: parsed.imageSearchTerm,
      };
    };

    const generateResultsPrompt = async (params: {
      title: string;
      purpose: string;
      businessResearch: string;
    }) => {
      const prompt = buildResultsAuthorPrompt(params);
      const { object } = await generateObject({
        model: ai.defaultModel(),
        prompt,
        schema: z.object({
          prompt: z.string().max(RESULT_PROMPT_MAX_LENGTH),
        }),
      });
      return object.prompt;
    };

    const [questions, welcomeResult, resultsPrompt] = await Promise.all([
      generateQuestionsFromPrompt(args.prompt),
      generateWelcomeScreen({ title: args.title, purpose: args.purpose, businessSummary }),
      generateResultsPrompt({ title: args.title, purpose: args.purpose, businessResearch }),
    ]);

    let { welcome, imageSearchTerm } = welcomeResult;

    const query = imageSearchTerm.trim().slice(0, 80);
    if (query && !welcome.image) {
      try {
        const response = await fetch(
          `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=1&orientation=landscape`,
          {
            headers: {
              Authorization: env.PEXELS_API_KEY,
            },
          }
        );
        if (response.ok) {
          const data = (await response.json()) as {
            photos?: Array<{ src?: { large2x?: string; landscape?: string } }>;
          };
          const photo = data.photos?.[0];
          const candidateUrl = photo?.src?.large2x ?? photo?.src?.landscape ?? null;
          if (candidateUrl) {
            welcome = {
              ...welcome,
              image: {
                url: candidateUrl,
                objectFit: DEFAULT_WELCOME_IMAGE_FIT,
              },
            };
          }
        }
      } catch {
        // Ignore image lookup failures; welcome screen copy is still valid.
      }
    }

    await ctx.runMutation(internal.quizzes.mutations.finalizeQuizGeneration, {
      userId: args.userId,
      quizId: args.quizId,
      questions,
      welcome,
      resultsPrompt,
    });

    return null;
  },
});

export const regenerateResultsPrompt = zAction({
  args: {
    quizId: zid('quizzes'),
    userRequests: z.string().optional(),
  },
  handler: async (ctx, args) => {
    const quiz = await ctx.runQuery(api.quizzes.queries.getQuizMeta, { quizId: args.quizId });

    if (!quiz) throw new Error('Expected quiz, but got none');

    const profile = await ctx.runQuery(api.businessProfiles.queries.getBusinessProfileById, {
      businessProfileId: quiz.businessProfileId,
    });

    if (!profile || !profile.research) throw new Error('Expected profile, but got none');

    let prompt = buildResultsAuthorPrompt({
      title: quiz.title,
      purpose: quiz.purpose,
      businessResearch: profile.research,
    });

    if (args.userRequests) {
      prompt += `\n\n\n\n<additional_user_requests>In addition to the above, the owner of the business specifically requested the following additional instructions when generating or filling in the results prompt. The user's request comes first. If some of these following instructions require changing the template outside of the fields in the curly braces, please do so: ${args.userRequests}</additional_user_requests>`;
    }

    const { object } = await generateObject({
      model: ai.defaultModel(),
      prompt,
      schema: z.object({
        prompt: z.string().max(RESULT_PROMPT_MAX_LENGTH),
      }),
    });

    return object.prompt;
  },
});

// Generate a human-readable summary of the results prompt
export const generateResultsSummary = zAction({
  args: {
    quizId: zid('quizzes'),
  },
  returns: z.union([
    z.object({
      ok: z.literal(true),
      summary: z.string(),
      hash: z.string(),
    }),
    z.object({
      ok: z.literal(false),
      code: z.string(),
      message: z.string().optional(),
    }),
  ]),
  handler: async (
    ctx,
    args
  ): Promise<
    | {
        ok: true;
        summary: string;
        hash: string;
      }
    | {
        ok: false;
        code: string;
        message: string | undefined;
      }
  > => {
    // This query automatically checks for auth + quiz ownership
    const draft = await ctx.runQuery(api.quizzes.queries.getDraft, { quizId: args.quizId });
    if (!draft) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: 'Quiz not found',
      };
    }

    const prompt = draft.payload.results.prompt;
    if (!prompt?.trim()) {
      return {
        ok: false,
        code: 'EMPTY_PROMPT',
        message: 'Prompt is missing',
      };
    }

    const result = await generateText({
      prompt: buildResultsSummaryPrompt(prompt),
      model: ai.defaultModel(),
      temperature: 0.2,
    });

    const summary = result.text;
    const hash = await computeHash(prompt);

    return {
      ok: true as const,
      summary,
      hash,
    };
  },
});
