import { internalAction } from "../_generated/server";
import { v, type Infer } from "convex/values";
import { z } from "zod";
import { zid, zodToConvex } from "convex-helpers/server/zod";
import { ideationResultZ } from "./validators";
import {
  createResearchPackFetcherPrompt,
  createIdeateQuizPrompt,
} from "./prompts";
import { generateObject, generateText, Output } from "ai";
import { openai, type OpenAIResponsesProviderOptions } from "@ai-sdk/openai";
import type { Doc } from "../_generated/dataModel";

// Minimal schema for the routed research packs result.
// Using zod so we can reuse in both openai call and convex schema.
// Note: The AI SDK's JSON schema generator does not understand custom/branded
// types like `zid()`. To ensure compatibility with response_format schemas,
// we define a JSON-Schema-friendly version for the model interaction and then
// validate/brand with the stricter schema before returning.
const routingResultSchema = z.object({
  match_high: z.array(zid("researchPacks")),
  match_partial: z.array(zid("researchPacks")),
});

const routingResultAiSchema = z.object({
  match_high: z.array(z.string()),
  match_partial: z.array(z.string()),
});

export const routeResearchPacks = internalAction({
  args: {
    businessProfileResearch: v.string(),
    userPreferences: v.object({
      primaryGoal: v.string(),
      additionalRequests: v.optional(v.string()),
    }),
    researchPackSnippets: v.array(
      v.object({
        id: v.id("researchPacks"),
        vertical: v.string(),
        businessModel: v.string(),
      }),
    ),
  },
  returns: zodToConvex(routingResultSchema),
  handler: async (_ctx, args) => {
    const { businessProfileResearch, userPreferences, researchPackSnippets } =
      args;

    const prompt = createResearchPackFetcherPrompt(
      businessProfileResearch,
      {
        primaryGoal: userPreferences.primaryGoal,
        additionalRequests: userPreferences.additionalRequests,
      },
      researchPackSnippets,
    );

    // Use a JSON-Schema-friendly schema for the AI call, then validate with the
    // stricter `routingResultSchema` (which uses `zid`) before returning.
    const { object } = await generateObject({
      model: openai("gpt-5-mini"),
      prompt,
      schema: routingResultAiSchema,
    });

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
  pack: Doc<"researchPacks">,
): Infer<typeof researchPackSchema> => {
  return {
    _id: pack._id,
    vertical: pack.vertical,
    businessModel: pack.businessModel,
    report: pack.report,
    sources: pack.sources,
    statistics: pack.statistics,
  };
};

const researchPackSchema = v.object({
  _id: v.id("researchPacks"),
  vertical: v.string(),
  businessModel: v.string(),
  report: v.string(),
  sources: v.array(
    v.object({ id: v.string(), title: v.string(), url: v.string() }),
  ),
  statistics: v.array(
    v.object({ id: v.string(), text: v.string(), source: v.string() }),
  ),
});

export const ideateQuiz = internalAction({
  args: {
    userId: v.string(),
    businessProfileResearch: v.string(),
    userPreferences: v.object({
      primaryGoal: v.string(),
      additionalRequests: v.optional(v.string()),
    }),
    researchPacks: v.object({
      match_high: v.array(researchPackSchema),
      match_partial: v.array(researchPackSchema),
    }),
  },
  returns: zodToConvex(ideationResultZ),
  handler: async (ctx, args) => {
    const prompt = createIdeateQuizPrompt(
      args.businessProfileResearch,
      {
        primaryGoal: args.userPreferences.primaryGoal,
        additionalRequests: args.userPreferences.additionalRequests,
      },
      args.researchPacks,
    );

    const { text } = await generateText({
      model: openai.responses("gpt-5-2025-08-07"),
      prompt,
      temperature: 0.8,
      experimental_output: Output.object({
        schema: ideationResultZ,
      }),
      tools: {
        web_search_preview: openai.tools.webSearchPreview({}),
      },
      providerOptions: {
        openai: {
          user: args.userId,
          reasoningEffort: "medium",
          textVerbosity: "low",
        } satisfies OpenAIResponsesProviderOptions,
      },
      toolChoice: "auto",
    });

    // Validate and return. The schema enforces dynamicDescription rules.
    return ideationResultZ.parse(JSON.parse(text));
  },
});
