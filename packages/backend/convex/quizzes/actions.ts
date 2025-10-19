import {
  DEFAULT_WELCOME_IMAGE_FIT,
  LLMQuestionSchema,
  RESULT_PROMPT_MAX_LENGTH,
  WelcomeScreenBaseSchema,
  WelcomeScreenReleaseSchema,
} from '@aery/types';
import { generateObject } from 'ai';
import { v } from 'convex/values';
import { z } from 'zod';
import { internal } from '../_generated/api';
import { action } from '../_generated/server';
import { ai } from '../lib/ai';
import { env } from '../lib/env';
import { assignQuestionAndOptionIds } from './assign_ids';
import { convertLLMQuestionsToDraft } from './llm_to_draft';
import {
  buildResultsAuthorPrompt,
  buildWelcomeScreenPrompt,
  quizGenerationSystemPrompt,
} from './prompts';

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
