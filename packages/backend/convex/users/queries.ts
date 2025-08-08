import { query } from "../_generated/server";
import { requireAuth } from "./utils";

export const isOnboarded = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);
    return user.isOnboarded;
  },
});
