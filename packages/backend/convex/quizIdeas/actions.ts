import { internalAction } from "../_generated/server";
import { v } from "convex/values";
import { z } from "zod";
import { zid, zodToConvex } from "convex-helpers/server/zod";
import { ideationResultZ } from "./validators";
import {
  createResearchPackFetcherPrompt,
  createIdeateQuizPrompt,
} from "./prompts";
import { generateObject, generateText, Output } from "ai";
import { openai, OpenAIResponsesProviderOptions } from "@ai-sdk/openai";

// Minimal schema for the routed research packs result.
// Using zod so we can reuse in both openai call and convex schema.
const routingResultSchema = z.object({
  match_high: z.array(zid("researchPacks")).default([]),
  match_partial: z.array(zid("researchPacks")).default([]),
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
      })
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
      researchPackSnippets
    );

    // Placeholder generateObject call; refine model/schema as needed.
    const { object } = await generateObject({
      model: openai("gpt-5-mini"),
      prompt,
      schema: routingResultSchema,
    });

    return object;
  },
});

// =============================
// Quiz Ideation
// -----------------------------
// Given: business profile research, user preferences, and routed research packs
// Return: exactly three quiz concepts (Best, Runner-up, Creative)

export const ideateQuiz = internalAction({
  args: {
    userId: v.string(),
    businessProfileResearch: v.string(),
    userPreferences: v.object({
      primaryGoal: v.string(),
      additionalRequests: v.optional(v.string()),
    }),
    researchPacks: v.object({
      match_high: v.array(
        v.object({
          id: v.id("researchPacks"),
          vertical: v.string(),
          businessModel: v.string(),
        })
      ),
      match_partial: v.array(
        v.object({
          id: v.id("researchPacks"),
          vertical: v.string(),
          businessModel: v.string(),
        })
      ),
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
      args.researchPacks
    );

    const { text } = await generateText({
      model: openai.responses("gpt-5-2025-08-07"),
      prompt,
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

    return ideationResultZ.parse(JSON.parse(text));
  },
});
