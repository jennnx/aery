import { query } from '../_generated/server';
import { v } from 'convex/values';

export const getOnboardingStatus = query({
  args: {},
  returns: v.object({
    completed: v.boolean(),
    stage: v.string(),
  }),
  handler: async () => {
    return {
      completed: false,
      stage: 'collectBusinessUrl',
    };
  },
});
