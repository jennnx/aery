import { internalQuery, query } from "../_generated/server";
import { requireAuth } from "./utils";

export const isOnboarded = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);
    return user.isOnboarded;
  },
});

// Helper query for `requireAuth` in contexts like workflows where we don't have direct access to the convex context.
export const me = internalQuery({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);
    return user;
  },
});
