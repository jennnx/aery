import { zid } from 'convex-helpers/server/zod';
import { zQuery } from './zod';

export const getScheduledFunctionStatus = zQuery({
  args: {
    scheduledFunctionId: zid('_scheduled_functions'),
  },
  handler: async (ctx, args) => {
    const job = await ctx.db.system.get(args.scheduledFunctionId);
    return job?.state?.kind ?? 'canceled';
  },
});
