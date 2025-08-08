import { generateObject, generateText } from "ai";
import { openai } from "@ai-sdk/openai";
import { google } from "@ai-sdk/google";
import {
  classifyBusinessProfilePrompt,
  summarizeBusinessProfilePrompt,
  buildWebSearchAgentPrompt,
} from "./prompts";
import { internalAction } from "../_generated/server";
import { v } from "convex/values";
import type { BusinessCategory } from "./constants";
import {
  businessCategorySchema,
  businessCategorySlugValidator,
} from "./constants";

export const classifyBusinessProfile = internalAction({
  args: {
    name: v.string(),
    websiteUrl: v.string(),
  },
  handler: async (_ctx, args): Promise<BusinessCategory["slug"]> => {
    const { name, websiteUrl } = args;

    const response = await generateText({
      model: google("gemini-2.5-flash-lite"),
      prompt: classifyBusinessProfilePrompt(name, websiteUrl),
      tools: {
        google_search: google.tools.googleSearch({}),
        url_context: google.tools.urlContext({}),
      },
      providerOptions: {
        google: {
          structuredOutputs: true,
        },
      },
    });

    const { text } = response;

    const category = businessCategorySchema.parse(JSON.parse(text));

    return category.slug;
  },
});

export const researchBusinessProfile = internalAction({
  args: {
    name: v.string(),
    websiteUrl: v.string(),
    category: businessCategorySlugValidator,
  },
  handler: async (_ctx, args): Promise<string> => {
    const { name, websiteUrl, category } = args;

    const response = await generateText({
      model: openai.responses("o4-mini"),
      system:
        "You are a business profile researcher. You thoroughly research the web about a business, and synthesized together with your expertise, return a thorough business report.",
      prompt: buildWebSearchAgentPrompt(name, websiteUrl, category),
      tools: {
        web_search_preview: openai.tools.webSearchPreview({}),
      },
    });

    return response.text;
  },
});

export const summarizeBusinessProfile = internalAction({
  args: {
    research: v.string(),
  },
  handler: async (ctx, args) => {
    const { research } = args;

    const response = await generateText({
      model: google.chat("gemini-2.0-flash"),
      prompt: summarizeBusinessProfilePrompt(research),
    });

    return response.text;
  },
});
