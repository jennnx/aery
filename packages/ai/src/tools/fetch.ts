import z from 'zod';
import { exa } from '../providers/exa';
import { tool } from 'ai';
import type { ContentsOptions } from 'exa-js';

const fetch = async (url: string, options: ContentsOptions) => {
  const results = await exa.getContents(url, options);
  return results;
};

export const fetchTool = () =>
  tool({
    description: `Given a specific URL, fetch the contents of the page with high-precision. Can also return contents of subpages or linked pages if requested.`,
    inputSchema: z.object({
      url: z.string().describe('The URL to fetch the contents of.'),
      subpages: z
        .number()
        .int()
        .min(0)
        .max(10)
        .describe(
          'The max number of subpages to fetch from the URL. Use 0 to only fetch the main url.'
        ),
      subpageTarget: z
        .array(z.string())
        .describe(
          'Plain-english string array of any sub pages to prioritize via fuzzy matching. e.g. ["about", "contact"]'
        ),
    }),
    execute: async ({ url, subpages, subpageTarget }) => {
      const results = await fetch(url, { subpages, subpageTarget });
      return results;
    },
  });
