import {
  tool,
  type UIDataTypes,
  type UIMessage,
  type UIMessagePart,
  type UITools,
} from 'ai';
import { z } from 'zod';
import { createExaClient } from '../../providers/exa';
import { getLastAssistant, isCustomToolPart } from '../../utils';

export const checkUrlToolName = 'checkUrlTool' as const;

const normalizeUrl = (raw: string): string => {
  const val = raw.trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val)) return val;
  return `https://${val}`;
};

async function urlExists(candidate: string): Promise<{
  exists: boolean;
  status: number;
  finalUrl: string;
}> {
  try {
    let res = await fetch(candidate, { method: 'HEAD' });
    if (res.status === 405 || res.status === 400) {
      res = await fetch(candidate, { method: 'GET' });
    }
    const okish = res.ok || (res.status >= 200 && res.status < 500);
    return {
      exists: okish,
      status: res.status,
      finalUrl: res.url ?? candidate,
    };
  } catch {
    return { exists: false, status: 0, finalUrl: candidate };
  }
}

export function createCheckUrlTool(exaApiKey: string) {
  return tool({
    description:
      'Validate a provided business website URL and, if reachable, fetch a one‑sentence summary of the site using Exa. Use this immediately after the user provides a URL.',
    inputSchema: z.object({
      url: z.string().describe('The raw website URL provided by the user.'),
    }),
    outputSchema: z.object({
      normalizedUrl: z
        .string()
        .describe('Canonicalized URL beginning with https://'),
      exists: z.boolean().describe('Whether the URL appears reachable.'),
      status: z.number().describe('HTTP status from the reachability check.'),
      finalUrl: z
        .string()
        .describe('The final URL after redirects observed during the check.'),
      summary: z
        .string()
        .nullable()
        .describe(
          'One‑sentence summary like: "It seems like {business name} is {description}." Null when unreachable.'
        ),
    }),
    execute: async ({ url }) => {
      const candidate = normalizeUrl(url);
      const { exists, status, finalUrl } = await urlExists(candidate);

      if (!exists) {
        return {
          normalizedUrl: candidate,
          exists: false,
          status,
          finalUrl,
          summary: null,
        };
      }

      const exa = createExaClient(exaApiKey);
      const response = await exa.getContents(finalUrl, {
        subpages: 1,
        subpageTarget: ['about'],
        summary: {
          query:
            'A one sentence summary of the website, starting with the phrase: It seems like {business name} is {business description}.',
        },
      });

      const summary: string | undefined = response.results?.[0]?.summary;

      return {
        normalizedUrl: candidate,
        exists: true,
        status,
        finalUrl,
        summary: summary ?? null,
      };
    },
  });
}

export const isCheckUrlToolPart = (part: UIMessagePart<UIDataTypes, UITools>) =>
  isCustomToolPart<'checkUrlTool', ReturnType<typeof createCheckUrlTool>>(
    part,
    checkUrlToolName
  );

export const getCurrentCheckUrlToolPart = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  messages: Message[]
) => {
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return undefined;
  return lastAssistant.parts.find(p => isCheckUrlToolPart(p));
};
