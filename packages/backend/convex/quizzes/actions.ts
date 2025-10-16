import {
  LLMQuestionSchema,
  RESULT_PROMPT_MAX_LENGTH,
  ResultsReleaseSchema,
  WelcomeScreenBaseSchema,
  WelcomeScreenReleaseSchema,
} from '@aery/types';
import { generateObject } from 'ai';
import { v } from 'convex/values';
import { z } from 'zod';
import { internal } from '../_generated/api';
import { action } from '../_generated/server';
import { ai } from '../lib/ai';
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

    const llmWelcomeSchema = WelcomeScreenBaseSchema.pick({
      ctaLabel: true,
      title: true,
      subtitle: true,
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
      return WelcomeScreenReleaseSchema.parse({
        ...object,
        enabled: true,
        layout: 'full',
      } satisfies z.infer<typeof WelcomeScreenReleaseSchema>);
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

    const [questions, welcome, resultsPrompt] = await Promise.all([
      generateQuestionsFromPrompt(args.prompt),
      generateWelcomeScreen({ title: args.title, purpose: args.purpose, businessSummary }),
      generateResultsPrompt({ title: args.title, purpose: args.purpose, businessResearch }),
    ]);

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
