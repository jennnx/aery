import { AIClient } from '@aery/ai';
import {
  classifyBusinessProfilePrompt,
  summarizeBusinessProfilePrompt,
  buildWebSearchAgentPrompt,
} from './prompts';
import { internalAction } from '../_generated/server';
import { v } from 'convex/values';
import type { BusinessCategory } from './constants';
import {
  businessCategorySchema,
  businessCategorySlugValidator,
} from './constants';

export const classifyBusinessProfile = internalAction({
  args: {
    name: v.string(),
    websiteUrl: v.string(),
  },
  handler: async (_ctx, args): Promise<BusinessCategory['slug']> => {
    const { name, websiteUrl } = args;

    const ai = new AIClient({
      apiKey: process.env.OPENROUTER_API_KEY!,
      // default model is grok-4-fast per migration policy
    });

    const response = await ai.generate({
      prompt: classifyBusinessProfilePrompt(name, websiteUrl),
      tools: {
        fetch: true,
        search: true,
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

    const ai = new AIClient({ apiKey: process.env.OPENROUTER_API_KEY! });
    const response = await ai.generate({
      system:
        'You are a business profile researcher. You thoroughly research the web about a business, and synthesized together with your expertise, return a thorough business report.',
      prompt: buildWebSearchAgentPrompt(name, websiteUrl, category),
      tools: {
        fetch: true,
        search: true,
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

    const ai = new AIClient({ apiKey: process.env.OPENROUTER_API_KEY! });
    const response = await ai.generate({
      prompt: summarizeBusinessProfilePrompt(research),
    });

    return response.text;
  },
});
