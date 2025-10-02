import { v } from 'convex/values';
import { query } from '../_generated/server';

export const getScheduledFunctionStatus = query({
  args: {
    scheduledFunctionId: v.id('_scheduled_functions'),
  },
  handler: async (ctx, args) => {
    const job = await ctx.db.system.get(args.scheduledFunctionId);
    return job?.state?.kind ?? 'canceled';
  },
});
