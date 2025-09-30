import { action } from '../_generated/server';
import { v } from 'convex/values';

export const summarizeWebsite = action({
  args: {
    domain: v.string(),
  },
  returns: v.object({
    summary: v.string(),
  }),
  handler: async (_, args) => {
    const { domain } = args;
    return {
      summary: `No summary available for ${domain}`,
    };
  },
});
