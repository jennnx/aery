import { internalQuery, query } from "../_generated/server";
import { requireAuth } from "../users/utils";
import { v } from "convex/values";

export const getBusinessProfiles = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);

    const businessProfiles = await ctx.db
      .query("businessProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", user.userId))
      .collect();

    return businessProfiles;
  },
});

export const getBusinessProfile = internalQuery({
  args: { businessProfileId: v.id("businessProfiles") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const businessProfile = await ctx.db.get(args.businessProfileId);
    if (businessProfile?.userId !== user.userId) {
      throw new Error("Unauthorized");
    }

    return businessProfile;
  },
});

export const getProfilingStatus = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);

    const profiles = await ctx.db
      .query("businessProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", user.userId))
      .collect();

    // Prefer a running job if one exists
    const running = profiles.find((p) => p.profilingState === "running");
    if (running) {
      return {
        profileId: running._id,
        profilingState: running.profilingState,
        profilingStep: running.profilingStep,
        summary: running.summary ?? null,
      } as const;
    }

    // Prefer the user's active profile if set
    const active = profiles.find((p) => p._id === user.activeBusinessProfileId);
    if (active) {
      return {
        profileId: active._id,
        profilingState: active.profilingState,
        profilingStep: active.profilingStep,
        summary: active.summary ?? null,
      } as const;
    }

    // Otherwise return the most recent
    const latest = profiles.sort(
      (a, b) => b._creationTime - a._creationTime,
    )[0];
    if (latest) {
      return {
        profileId: latest._id,
        profilingState: latest.profilingState,
        profilingStep: latest.profilingStep,
        summary: latest.summary ?? null,
      } as const;
    }
    return null;
  },
});

export const _isProfilingRunning = internalQuery({
  args: { businessProfileId: v.id("businessProfiles") },
  handler: async (ctx, args) => {
    const doc = await ctx.db.get(args.businessProfileId);
    return doc?.profilingState === "running";
  },
});

// Internal helper for workflows and other server contexts without auth context.
// Validates ownership based on the provided userId rather than ctx.auth.
export const _getBusinessProfileForUser = internalQuery({
  args: { businessProfileId: v.id("businessProfiles"), userId: v.string() },
  handler: async (ctx, args) => {
    const businessProfile = await ctx.db.get(args.businessProfileId);
    if (!businessProfile) {
      throw new Error("Business profile not found");
    }
    if (businessProfile.userId !== args.userId) {
      throw new Error("Unauthorized");
    }
    return businessProfile;
  },
});
