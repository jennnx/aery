import { internalAction } from '../_generated/server';
import { v } from 'convex/values';
import { api } from '../_generated/api';

// Internal scheduled action: generate a quiz from a chosen idea.
// For MVP, we create a minimal quiz and record the result for the UI.
export const runQuizGeneration = internalAction({
  args: {
    userId: v.string(),
    businessProfileId: v.id('businessProfiles'),
    idea: v.object({
      ideaName: v.string(),
      ideaOneLiner: v.string(),
      ideaFullDescription: v.string(),
      ideaSupportingStat: v.object({ text: v.string(), source: v.string() }),
      ideaSlot: v.union(
        v.literal('best'),
        v.literal('runner_up'),
        v.literal('creative')
      ),
    }),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    // Create minimal quiz for now (full generation will replace this)
    const quizId = await ctx.runMutation(
      api.quizzes.mutations.createMinimalQuiz,
      {
        businessProfileId: args.businessProfileId,
        title: args.idea.ideaName,
        // Default type for MVP
        quizType: 'diagnostic',
      }
    );

    // Record last result for the UI to navigate
    await ctx.runMutation(api.users.mutations.setLastQuizCreationResult, {
      userId: args.userId,
      quizId,
    });
    return null;
  },
});
