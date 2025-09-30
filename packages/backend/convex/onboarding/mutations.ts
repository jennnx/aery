import { mutation } from '../_generated/server';
import { v } from 'convex/values';

export const saveBusinessUrl = mutation({
  args: {
    businessUrl: v.string(),
  },
  returns: v.null(),
  handler: async () => {
    return null;
  },
});
