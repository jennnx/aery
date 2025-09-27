import { action, internalAction } from '../_generated/server';
import { v } from 'convex/values';
import { internal } from '../_generated/api';

// Internal scheduled action to perform business profiling via LLM.
// NOTE: The actual LLM/model call is intentionally stubbed; implement later.
export const runBusinessProfiling = internalAction({
  args: {
    userId: v.string(),
    name: v.string(),
    websiteUrl: v.optional(v.string()),
    category: v.optional(v.string()),
    summary: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    // Placeholder account policy: assumed enforced at scheduling time.

    // TODO: Build prompt via buildBusinessProfilePrompt(name, url, category, summary)
    // const prompt = buildBusinessProfilePrompt(args.name, args.websiteUrl ?? '', (args.category as any), args.summary ?? '');
    // TODO: Call AI model and parse structured result
    // const result = await callModel(prompt)
    // Expected result shape:
    // { name: string, logoUrl?: string | null, websiteUrl?: string | null, research: string, summary: string }

    // For now, use a deterministic stub
    const result = {
      name: args.name,
      logoUrl: null as string | null,
      websiteUrl: args.websiteUrl ?? null,
      research: 'TODO: research text',
      summary: 'TODO: summary text',
    };

    await ctx.runMutation(
      internal.businessProfiles.mutations.saveProfileFromResearch,
      {
        userId: args.userId,
        name: result.name,
        logoUrl: result.logoUrl,
        websiteUrl: result.websiteUrl,
        research: result.research,
        summary: result.summary,
      }
    );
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
