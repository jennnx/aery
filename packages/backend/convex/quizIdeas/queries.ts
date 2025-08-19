import { query } from "../_generated/server";
import { requireAuth } from "../users/utils";
import { v } from "convex/values";

// Returns the ideation job for the current user scoped to a business profile
export const getIdeationStatus = query({
  args: {
    businessProfileId: v.id("businessProfiles"),
  },
  handler: async (ctx, args) => {
    const me = await requireAuth(ctx);

    const row = await ctx.db
      .query("quizIdeations")
      .withIndex("by_user_and_profile", (q) =>
        q
          .eq("userId", me.userId)
          .eq("businessProfileId", args.businessProfileId),
      )
      .first();

    if (!row) return null;

    return {
      state: row.state,
      step: row.step,
      workflowId: row.workflowId ?? null,
      result: row.result ?? null,
      preferences: row.preferences ?? null,
    } as const;
  },
});
