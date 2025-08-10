import { query } from "../_generated/server";
import { v } from "convex/values";
import { requireAuth } from "../users/utils";

// Return the single draft for a quiz, or null if none exists.
// Shape: { draftId, payload, updatedAt } | null
export const getDraft = query({
  args: { quizId: v.id("quizzes") },
  returns: v.union(
    v.object({
      draftId: v.id("quizDrafts"),
      payload: v.any(),
      updatedAt: v.number(),
    }),
    v.null(),
  ),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz || quiz.userId !== user.userId) {
      return null;
    }

    const draft = await ctx.db
      .query("quizDrafts")
      .withIndex("by_quiz", (q) => q.eq("quizId", args.quizId))
      .unique();

    if (!draft) return null;

    return {
      draftId: draft._id,
      payload: draft.payload,
      updatedAt: draft.updatedAt,
    };
  },
});
