import z from 'zod';
import { exa } from '../providers/exa';
import { tool } from 'ai';
import type { BaseSearchOptions } from 'exa-js';

const search = async (query: string, options: BaseSearchOptions) => {
  const results = await exa.search(query, options);
  return results;
};

export const searchTool = (n: number) =>
  tool({
    description: `Search the web for information. Return up to ${n} results of the most relevant cleaned, markdown-formatted webpages.`,
    inputSchema: z.object({
      query: z.string(),
    }),
    execute: async ({ query }) => {
      const results = await search(query, { numResults: n });
      return results;
    },
  });
