import z from 'zod';
import { exa } from '../providers/exa';
import { tool } from 'ai';
import type { BaseSearchOptions } from 'exa-js';

const search = async (query: string, options: BaseSearchOptions) => {
  const results = await exa.search(query, options);
  return results;
};

export const searchTool = tool({
  description: `Search the web for information. Return up to n results of the most relevant cleaned, markdown-formatted webpages.`,
  inputSchema: z.object({
    query: z.string(),
    n: z
      .number()
      .int()
      .min(1)
      .max(10)
      .default(5)
      .describe('The number of results to return, defaults to 5'),
  }),
  execute: async ({ query, n }) => {
    const results = await search(query, { numResults: n });
    return results;
  },
});
