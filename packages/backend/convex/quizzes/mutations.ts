import { mutation } from "../_generated/server";
import { v } from "convex/values";
import { validateReleasePayload } from "@aery/types";
import { requireAuth } from "../users/utils";

// Publish an immutable Release after validating payload with @aery/types
export const publishRelease = mutation({
  args: {
    quizId: v.id("quizzes"),
    payload: v.any(),
    version: v.number(),
  },
  returns: v.id("quizReleases"),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const publishedBy = user.userId;
    const publishedAt = Date.now();

    const validation = validateReleasePayload(args.payload);
    if (!validation.ok) {
      throw new Error(
        `Release payload failed validation:\n` + validation.errors.join("\n"),
      );
    }

    const id = await ctx.db.insert("quizReleases", {
      quizId: args.quizId,
      version: args.version,
      publishedAt,
      publishedBy,
      payload: args.payload,
    });
    return id;
  },
});
