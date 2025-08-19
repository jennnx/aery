import { internalQuery, query } from "../_generated/server";
import { auth, requireAuth } from "./utils";
import { v } from "convex/values";

export const isOnboarded = query({
  args: {},
  returns: v.boolean(),
  handler: async (ctx) => {
    const user = await requireAuth(ctx);
    return user.isOnboarded;
  },
});

export const authState = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      convexUserId: v.id("users"),
      activeBusinessProfileId: v.union(v.id("businessProfiles"), v.null()),
      isOnboarded: v.boolean(),
    }),
  ),
  handler: async (ctx) => {
    const user = await auth(ctx);
    if (!user) return null;
    return {
      convexUserId: user.convexId,
      activeBusinessProfileId: user.activeBusinessProfileId,
      isOnboarded: user.isOnboarded,
    };
  },
});

// Helper query for `requireAuth` in contexts like workflows where we don't have direct access to the convex context.
export const me = internalQuery({
  args: {},
  returns: v.any(),
  handler: async (ctx) => {
    const user = await requireAuth(ctx);
    return user;
  },
});
