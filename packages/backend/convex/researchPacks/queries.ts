import { internalQuery } from "../_generated/server";

export const getAll = internalQuery({
  args: {},
  handler: async (ctx) => {
    const researchPacks = await ctx.db.query("researchPacks").collect();
    return researchPacks;
  },
});
