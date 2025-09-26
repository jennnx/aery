import z from 'zod';
import { createExaClient } from '../providers/exa';
import {
  tool,
  type UIMessagePart,
  type UIDataTypes,
  type UITools,
  type UIMessage,
} from 'ai';
import type { ContentsOptions } from 'exa-js';
import { getLastAssistant, isCustomToolPart } from '../utils';

export const fetchToolName = 'fetchTool' as const;

export function createFetchTool(exaApiKey: string) {
  const exaFetch = async (url: string, options: ContentsOptions) => {
    const results = await createExaClient(exaApiKey).getContents(url, options);
    return results;
  };

  return tool({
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
      const results = await exaFetch(url, { subpages, subpageTarget });
      return results;
    },
  });
}

export const isFetchToolPart = (part: UIMessagePart<UIDataTypes, UITools>) =>
  isCustomToolPart<'fetchTool', ReturnType<typeof createFetchTool>>(
    part,
    fetchToolName
  );

export const getCurrentFetchToolPart = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  messages: Message[]
) => {
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return undefined;
  return lastAssistant.parts.find(isFetchToolPart);
};
