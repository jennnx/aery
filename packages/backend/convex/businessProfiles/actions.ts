import { action, internalAction } from '../_generated/server';
import { v } from 'convex/values';
import { internal } from '../_generated/api';
import {
  buildBusinessProfilePrompt,
  summarizeBusinessResearchPrompt,
} from './prompts';
import type { Categories } from './prompts';
import { ai, tools } from '../lib/ai';
import { generateObject, generateText, stepCountIs } from 'ai';
import type { OpenRouterProviderOptions } from '@aery/ai';
import z from 'zod';

// Internal scheduled action to perform business profiling via LLM.
export const runBusinessProfiling = internalAction({
  args: {
    userId: v.string(),
    name: v.string(),
    websiteUrl: v.string(),
    category: v.string(),
    summary: v.string(),
    overwriteExisting: v.union(v.literal(true), v.null()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const prompt = buildBusinessProfilePrompt(
      args.name,
      args.websiteUrl,
      args.category as Categories[number],
      args.summary
    );
    const { text: researchResult } = await generateText({
      model: ai.defaultModel(),
      prompt,
      providerOptions: {
        openrouter: {
          user: args.userId,
          reasoning: {
            effort: 'medium',
            enabled: true,
          },
        } satisfies OpenRouterProviderOptions,
      },
      toolChoice: 'auto',
      tools,
      stopWhen: stepCountIs(7),
    });

    if (!researchResult) {
      return null;
    }

    const data = await generateObject({
      model: ai.defaultModel(),
      prompt: summarizeBusinessResearchPrompt(researchResult),
      schema: z.object({
        summary: z.string(),
      }),
    });

    const { summary } = data.object;

    if (args.overwriteExisting) {
      await ctx.runMutation(
        internal.businessProfiles.mutations.saveProfileFromResearch,
        {
          userId: args.userId,
          name: args.name,
          websiteUrl: args.websiteUrl,
          research: researchResult,
          summary: summary,
        }
      );
    } else {
      await ctx.runMutation(
        internal.businessProfiles.mutations.saveProfileFromResearch,
        {
          userId: args.userId,
          name: args.name,
          websiteUrl: args.websiteUrl,
          research: researchResult,
          summary: summary,
        }
      );
    }
    return null;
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
