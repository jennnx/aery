import { internalAction } from '../_generated/server';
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
