import {
  tool,
  type UIDataTypes,
  type UIMessage,
  type UIMessagePart,
  type UITools,
} from 'ai';
import { z } from 'zod';
import type { InputPolicyContext, SubmitDecision } from '../../policies/types';
import { getLastAssistant, isCustomToolPart } from '../../utils';

export const urlValidatorToolName = 'urlValidatorTool' as const;

export const urlValidatorTool = tool({
  description:
    'Display a card asking the user for their business website URL and a button to check it. The UI should also include a small link saying "I don\'t have a business url" that the user can click to indicate they do not have one.',
  inputSchema: z.object({}),
  outputSchema: z.object({
    hasUrl: z.boolean().describe('Whether the user provided a URL.'),
    normalizedUrl: z
      .string()
      .nullable()
      .describe('The normalized URL (https://...), or null if none provided.'),
    exists: z
      .boolean()
      .optional()
      .describe('Server connectivity check result when hasUrl is true.'),
    reason: z
      .enum(['no_url', 'invalid_url', 'network_error'])
      .optional()
      .describe('Optional reason for failure or no URL path.'),
  }),
});

export const isUrlValidatorPart = (part: UIMessagePart<UIDataTypes, UITools>) =>
  isCustomToolPart<'urlValidatorTool', typeof urlValidatorTool>(
    part,
    urlValidatorToolName
  );

export const getCurrentUrlValidatorToolPart = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  messages: Message[]
) => {
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return undefined;
  return lastAssistant.parts.find(p => isUrlValidatorPart(p));
};

export const ruleBlockInputWhenUrlValidatorOpen = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  ctx: InputPolicyContext<Message>
): boolean => {
  const part = getCurrentUrlValidatorToolPart(ctx.messages);
  return part?.state === 'input-available';
};

export const ruleBlockSubmitWhenUrlValidatorOpen = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  ctx: InputPolicyContext<Message>
): SubmitDecision => {
  const part = getCurrentUrlValidatorToolPart(ctx.messages);
  if (part?.state === 'input-available') return { ok: false };
  return { ok: true };
};

// URL Check Utils below
type UrlExistsCheck = (args: { url: string }) => Promise<{
  finalUrl: string;
  exists: boolean;
}>;

type AddToolResultForUrlValidator = (args: {
  tool: typeof urlValidatorToolName;
  toolCallId: string;
  output: {
    hasUrl: boolean;
    normalizedUrl: string | null;
    exists?: boolean;
    reason?: 'no_url' | 'invalid_url' | 'network_error';
  };
}) => void;

const normalizeUrl = (raw: string): string => {
  const val = raw.trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val)) return val;
  return `https://${val}`;
};

const isValidUrl = (raw: string): boolean => {
  const candidate = normalizeUrl(raw);
  try {
    new URL(candidate);
    return true;
  } catch {
    return false;
  }
};

export function createUrlCheckHandler(deps: {
  addToolResult: AddToolResultForUrlValidator;
  checkUrlExists: UrlExistsCheck;
  onAfter?: () => void;
}) {
  const { addToolResult, checkUrlExists, onAfter } = deps;
  return async ({
    toolCallId,
    url,
  }: {
    toolCallId: string;
    url: string;
  }): Promise<boolean> => {
    const val = (url ?? '').trim();
    if (!val || !isValidUrl(val)) {
      addToolResult({
        tool: urlValidatorToolName,
        toolCallId,
        output: {
          hasUrl: true,
          normalizedUrl: normalizeUrl(val ?? ''),
          exists: false,
          reason: 'invalid_url',
        },
      });
      onAfter?.();
      return false;
    }

    try {
      const res = await checkUrlExists({ url: val });
      addToolResult({
        tool: urlValidatorToolName,
        toolCallId,
        output: {
          hasUrl: true,
          normalizedUrl: res.finalUrl,
          exists: !!res.exists,
          ...(res.exists ? {} : { reason: 'network_error' }),
        },
      });
      onAfter?.();
      return !!res.exists;
    } catch {
      addToolResult({
        tool: urlValidatorToolName,
        toolCallId,
        output: {
          hasUrl: true,
          normalizedUrl: normalizeUrl(val),
          exists: false,
          reason: 'network_error',
        },
      });
      onAfter?.();
      return false;
    }
  };
}
