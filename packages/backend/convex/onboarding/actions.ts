import { action } from '../_generated/server';
import { v } from 'convex/values';
import { createExaClient } from '@aery/ai';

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

export const verifyWebsiteIsCorrect = action({
  args: {
    websiteUrl: v.string(),
  },
  handler: async (_, args): Promise<string | null> => {
    const { websiteUrl } = args;
    const exa = createExaClient(process.env.EXA_API_KEY!);

    const response = await exa.getContents(websiteUrl, {
      subpages: 1,
      subpageTarget: ['about'],
      summary: {
        query:
          'A one sentence summary of the website, starting with the phrase: It seems like {business name} is {business description}.',
      },
    });

    const summary =
      response.results.length > 0 ? response?.results?.[0]?.summary : null;

    if (!summary) {
      return null;
    }

    return summary + ' Is this the correct business?';
  },
});
