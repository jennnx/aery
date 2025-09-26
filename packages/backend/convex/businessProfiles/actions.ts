import { tools } from '../lib/ai';
import {
  classifyBusinessProfilePrompt,
  summarizeBusinessProfilePrompt,
  buildWebSearchAgentPrompt,
} from './prompts';
import { internalAction, action } from '../_generated/server';
import { v } from 'convex/values';
import type { BusinessCategory } from './constants';
import {
  businessCategorySchema,
  businessCategorySlugValidator,
} from './constants';
import { ai } from '../lib/ai';
import { generateText } from 'ai';

export const classifyBusinessProfile = internalAction({
  args: {
    name: v.string(),
    websiteUrl: v.string(),
  },
  handler: async (_ctx, args): Promise<BusinessCategory['slug']> => {
    const { name, websiteUrl } = args;

    const response = await generateText({
      model: ai.defaultModel(),
      prompt: classifyBusinessProfilePrompt(name, websiteUrl),
      // Tools are centrally instantiated in lib/ai.ts with EXA key bound
      tools,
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
      model: ai.defaultModel(),
      system:
        'You are a business profile researcher. You thoroughly research the web about a business, and synthesized together with your expertise, return a thorough business report.',
      prompt: buildWebSearchAgentPrompt(name, websiteUrl, category),
      tools,
    });

    return response.text;
  },
});

export const summarizeBusinessProfile = internalAction({
  args: {
    research: v.string(),
  },
  handler: async (_, args) => {
    const { research } = args;

    const response = await generateText({
      model: ai.defaultModel(),
      prompt: summarizeBusinessProfilePrompt(research),
    });

    return response.text;
  },
});

export const checkUrlExists = action({
  args: {
    url: v.string(),
  },
  returns: v.object({
    exists: v.boolean(),
    status: v.number(),
    finalUrl: v.string(),
  }),
  handler: async (_ctx, args) => {
    const normalize = (raw: string): string => {
      const val = raw.trim();
      if (!val) return '';
      if (/^https?:\/\//i.test(val)) return val;
      return `https://${val}`;
    };

    const candidate = normalize(args.url);
    try {
      // Prefer HEAD; fall back to GET if HEAD not allowed.
      let res = await fetch(candidate, { method: 'HEAD' });
      if (res.status === 405 || res.status === 400) {
        res = await fetch(candidate, { method: 'GET' });
      }
      const okish = res.ok || (res.status >= 200 && res.status < 500);
      return {
        exists: okish,
        status: res.status,
        finalUrl: res.url ?? candidate,
      };
    } catch {
      return { exists: false, status: 0, finalUrl: candidate };
    }
  },
});
