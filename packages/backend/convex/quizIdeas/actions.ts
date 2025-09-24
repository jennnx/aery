import { z } from 'zod';
import { zid } from 'convex-helpers/server/zod';
import { zInternalAction } from '../utils/zod';
import { ideationResultZ } from './validators';
import {
  createResearchPackFetcherPrompt,
  createIdeateQuizPrompt,
} from './prompts';
import { createToolSet, type OpenRouterProviderOptions } from '@aery/ai';
import type { Doc } from '../_generated/dataModel';
import { generateObject, generateText } from 'ai';
import { ai } from '../lib/ai';

// Minimal schema for the routed research packs result.
// Using zod so we can reuse in both openai call and convex schema.
// Note: The AI SDK's JSON schema generator does not understand custom/branded
// types like `zid()`. To ensure compatibility with response_format schemas,
// we define a JSON-Schema-friendly version for the model interaction and then
// validate/brand with the stricter schema before returning.
const routingResultSchema = z.object({
  match_high: z.array(zid('researchPacks')),
  match_partial: z.array(zid('researchPacks')),
});

const routingResultAiSchema = z.object({
  match_high: z.array(z.string()),
  match_partial: z.array(z.string()),
});

export const routeResearchPacks = zInternalAction({
  args: {
    businessProfileResearch: z.string(),
    userPreferences: z.object({
      primaryGoal: z.string(),
      additionalRequests: z.string().optional(),
    }),
    researchPackSnippets: z.array(
      z.object({
        id: zid('researchPacks'),
        vertical: z.string(),
        businessModel: z.string(),
      })
    ),
  },
  returns: routingResultSchema,
  handler: async (_ctx, args) => {
    const { businessProfileResearch, userPreferences, researchPackSnippets } =
      args;

    const prompt = createResearchPackFetcherPrompt(
      businessProfileResearch,
      {
        primaryGoal: userPreferences.primaryGoal,
        additionalRequests: userPreferences.additionalRequests,
      },
      researchPackSnippets
    );

    const { object } = await generateObject({
      model: ai.defaultModel(),
      prompt,
      schema: routingResultAiSchema,
    });

    // strict parse to narrow type from string to zid
    const parsed = routingResultSchema.parse(object);
    return parsed;
  },
});

// =============================
// Quiz Ideation
// -----------------------------
// Given: business profile research, user preferences, and routed research packs
// Return: exactly three quiz concepts (Best, Runner-up, Creative)

export const filterPack = (
  pack: Doc<'researchPacks'>
): z.infer<typeof researchPackSchema> => {
  return {
    _id: pack._id,
    vertical: pack.vertical,
    businessModel: pack.businessModel,
    report: pack.report,
    sources: pack.sources,
    statistics: pack.statistics,
  };
};

const researchPackSchema = z.object({
  _id: zid('researchPacks'),
  vertical: z.string(),
  businessModel: z.string(),
  report: z.string(),
  sources: z.array(
    z.object({ id: z.string(), title: z.string(), url: z.string() })
  ),
  statistics: z.array(
    z.object({ id: z.string(), text: z.string(), source: z.string() })
  ),
});

export const ideateQuiz = zInternalAction({
  args: {
    workosUserId: z.string(),
    businessProfileResearch: z.string(),
    userPreferences: z.object({
      primaryGoal: z.string(),
      additionalRequests: z.string().optional(),
    }),
    researchPacks: z.object({
      match_high: z.array(researchPackSchema),
      match_partial: z.array(researchPackSchema),
    }),
  },
  returns: ideationResultZ,
  handler: async (_ctx, args) => {
    const prompt = createIdeateQuizPrompt(
      args.businessProfileResearch,
      {
        primaryGoal: args.userPreferences.primaryGoal,
        additionalRequests: args.userPreferences.additionalRequests,
      },
      args.researchPacks
    );

    const { text } = await generateText({
      model: ai.defaultModel(),
      prompt,
      temperature: 0.8,
      tools: createToolSet({
        fetch: true,
        search: true,
      }),
      providerOptions: {
        openrouter: {
          user: args.workosUserId,
        } satisfies OpenRouterProviderOptions,
      },
    });

    return ideationResultZ.parse(JSON.parse(text));
  },
});
