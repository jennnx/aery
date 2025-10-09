import { tool } from 'ai';
import type { BaseSearchOptions } from 'exa-js';
import z from 'zod';
import { createExaClient } from '../providers/exa';

export function createSearchTool(exaApiKey: string) {
  const search = async (query: string, options: BaseSearchOptions) => {
    const results = await createExaClient(exaApiKey).search(query, options);
    return results;
  };

  return tool({
    description:
      'Search the web for information. Return up to n results of the most relevant cleaned, markdown-formatted webpages.',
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
}
