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

// List quizzes for the current user's active business profile (descending by creation time)
export const listForActiveProfile = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("quizzes"),
      _creationTime: v.number(),
      title: v.string(),
      businessProfileId: v.id("businessProfiles"),
      activeReleaseId: v.union(v.id("quizReleases"), v.null()),
    }),
  ),
  handler: async (ctx) => {
    const user = await requireAuth(ctx);
    if (!user.activeBusinessProfileId) {
      return [];
    }

    const rows = await ctx.db
      .query("quizzes")
      .withIndex("by_user_and_profile", (q) =>
        q
          .eq("userId", user.userId)
          .eq("businessProfileId", user.activeBusinessProfileId!),
      )
      .order("desc")
      .collect();

    return rows.map((r) => ({
      _id: r._id,
      _creationTime: r._creationTime,
      title: r.title,
      businessProfileId: r.businessProfileId,
      activeReleaseId: r.activeReleaseId,
    }));
  },
});

// List releases for a quiz (descending by version) and include the activeReleaseId
export const listReleasesForQuiz = query({
  args: { quizId: v.id("quizzes") },
  returns: v.object({
    activeReleaseId: v.union(v.id("quizReleases"), v.null()),
    releases: v.array(
      v.object({
        _id: v.id("quizReleases"),
        version: v.number(),
        publishedAt: v.number(),
        publishedBy: v.string(),
      }),
    ),
  }),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz || quiz.userId !== user.userId) {
      return { activeReleaseId: null, releases: [] };
    }

    const rows = await ctx.db
      .query("quizReleases")
      .withIndex("by_quiz_version", (q) => q.eq("quizId", args.quizId))
      .order("desc")
      .collect();

    return {
      activeReleaseId: quiz.activeReleaseId,
      releases: rows.map((r) => ({
        _id: r._id,
        version: r.version,
        publishedAt: r.publishedAt,
        publishedBy: r.publishedBy,
      })),
    };
  },
});
