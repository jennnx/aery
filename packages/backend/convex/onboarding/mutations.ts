import { generateText } from 'ai';
import { v } from 'convex/values';
import { mutation } from '../_generated/server';
import { ai } from '../lib/ai';
import { ensureBusinessProfileOwnedBy } from '../users/ownership';
import { requireAuth } from '../users/utils';

type SaveManualBusinessDetailsResult = { summary: string | null };

export const saveManualBusinessDetails = mutation({
  args: {
    businessProfileId: v.id('businessProfiles'),
    businessName: v.string(),
    offering: v.string(),
    idealCustomer: v.string(),
    rawNotes: v.string(),
  },
  returns: v.object({ summary: v.union(v.string(), v.null()) }),
  handler: async (ctx, args): Promise<SaveManualBusinessDetailsResult> => {
    const user = await requireAuth(ctx);
    await ensureBusinessProfileOwnedBy(ctx, args.businessProfileId, user.workosUserId);

    const prompt = [
      'You are a senior marketing strategist summarizing a business for internal onboarding.',
      'Write a tight 2-sentence summary that captures:',
      '- What the business sells and the pain it solves.',
      '- Who the ideal customer is and how the offer is positioned.',
      'Keep it plain text (no markdown).',
      '',
      `Business Name: ${args.businessName}`,
      `Offering: ${args.offering}`,
      `Ideal Customer: ${args.idealCustomer}`,
      'Additional Notes:',
      args.rawNotes,
    ].join('\n');

    const { text } = await generateText({
      model: ai.defaultModel(),
      prompt,
    });

    const summary =
      (text ?? '').trim() ||
      `${args.businessName} serves ${args.idealCustomer} with ${args.offering}.`;

    const researchDoc = [
      `Business Name: ${args.businessName}`,
      `Offering: ${args.offering}`,
      `Ideal Customer: ${args.idealCustomer}`,
      '',
      'User Notes:',
      args.rawNotes,
    ].join('\n');

    await ctx.db.patch(args.businessProfileId, {
      name: args.businessName,
      summary,
      research: researchDoc,
      websiteUrl: undefined,
    });

    return { summary };
  },
});
