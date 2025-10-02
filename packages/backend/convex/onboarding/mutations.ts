import { mutation } from '../_generated/server';
import { v } from 'convex/values';
import type { Id } from '../_generated/dataModel';
import { requireAuth } from '../users/utils';
import { ensureBusinessProfileOwnedBy } from '../users/ownership';
import { api, internal } from '../_generated/api';
import { createOnboardingQuizPrompt } from './prompts';
import { ai } from '../lib/ai';
import { generateText } from 'ai';

type SaveManualBusinessDetailsArgs = {
  businessProfileId: Id<'businessProfiles'>;
  businessName: string;
  offering: string;
  idealCustomer: string;
  rawNotes: string;
};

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
    await ensureBusinessProfileOwnedBy(
      ctx,
      args.businessProfileId,
      user.workosUserId
    );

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

type StartOnboardingQuizArgs = {
  businessProfileId: Id<'businessProfiles'>;
  specialRequests: string | null;
};

type StartOnboardingQuizResult = {
  quizId: Id<'quizzes'>;
  jobId: Id<'_scheduled_functions'>;
};

export const startOnboardingQuiz = mutation({
  args: {
    businessProfileId: v.id('businessProfiles'),
    specialRequests: v.union(v.string(), v.null()),
  },
  returns: v.object({
    quizId: v.id('quizzes'),
    jobId: v.id('_scheduled_functions'),
  }),
  handler: async (ctx, args): Promise<StartOnboardingQuizResult> => {
    const user = await requireAuth(ctx);
    const profile = await ensureBusinessProfileOwnedBy(
      ctx,
      args.businessProfileId,
      user.workosUserId
    );

    if (!profile.summary) {
      throw new Error(
        'Business summary unavailable. Complete profiling first.'
      );
    }

    const research = profile.research ?? '';
    const prompt = createOnboardingQuizPrompt({
      businessName: profile.name,
      businessSummary: profile.summary,
      businessResearch: research,
      specialRequests: args.specialRequests ?? '',
    });

    const title = `${profile.name} Quiz`;
    const purpose = `Auto-generated onboarding quiz for ${profile.name}`;

    const quizId = (await ctx.runMutation(
      api.quizzes.mutations.createMinimalQuiz,
      {
        businessProfileId: args.businessProfileId,
        title,
        purpose,
        markUserOnboarded: false,
      }
    )) as Id<'quizzes'>;

    const jobId = (await ctx.scheduler.runAfter(
      0,
      internal.quizzes.actions.generateQuizFromPrompt,
      {
        userId: user.workosUserId,
        businessProfileId: args.businessProfileId,
        quizId,
        prompt,
      }
    )) as Id<'_scheduled_functions'>;

    await ctx.db.patch(quizId, { creationJobId: jobId });

    const me = await ctx.db
      .query('users')
      .withIndex('by_workos_user_id', q =>
        q.eq('workosUserId', user.workosUserId)
      )
      .first();
    if (me) {
      const existing = me.quizCreationJobIds ?? [];
      await ctx.db.patch(me._id, {
        quizCreationJobIds: [...existing, jobId],
      });
    }

    return { quizId, jobId };
  },
});
