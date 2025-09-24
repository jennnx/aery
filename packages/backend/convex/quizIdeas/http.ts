import {
  Experimental_Agent as Agent,
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
} from 'ai';
import { includeContext } from '../lib/ui_context';

import type { UIMessage } from 'ai';
import { httpAction } from '../_generated/server';
import { createChatModel } from '@aery/ai';
import { api } from '../_generated/api';
import {
  CREATE_MULTIPLE_CHOICE_MESSAGE_TOOL_NAME,
  createQuizFromDetailsTool,
  createQuizIdeationChooseGoalMessageTool,
} from './tools';
import type { OpenRouterProviderOptions } from '@aery/ai';
import { yesIdeaPrompt } from './prompts';
import { cors } from '../utils/cors';
import { AeryUIMessage } from '@aery/types/ai';

type ConversationRoute = 'needsRouting' | 'hasIdea' | 'noIdea';

const hasIdeaAgent = new Agent({
  model: createChatModel({ apiKey: process.env.OPENROUTER_API_KEY! }),
  system: yesIdeaPrompt(),
  tools: {
    createQuizFromDetailsTool,
  },
});

// Unfortunately as of Sep 23 2025, the agent does not support adding custom data to the stream.
// For this use case wee will instead use streamText()
// const noIdeaAgent = new Agent({
//   model: createChatModel({ apiKey: process.env.OPENROUTER_API_KEY! }),
//   system: ``,
//   tools: {
//     createQuizIdeationChooseGoalMessageTool,
//   },
// });

function extractUserText(message: UIMessage): string {
  if (!('parts' in message) || !Array.isArray(message.parts)) return '';
  return message.parts
    .filter(
      (part): part is { type: 'text'; text: string } =>
        part?.type === 'text' &&
        typeof (part as { text?: unknown }).text === 'string'
    )
    .map(part => part.text)
    .join('')
    .trim();
}

function normalizeForRouting(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[—–]/g, '-')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ');
}

function determineRoute(messages: ReadonlyArray<UIMessage>): ConversationRoute {
  const firstUserMessage = messages.find(message => message.role === 'user');
  if (!firstUserMessage) {
    return 'needsRouting';
  }

  const rawText = extractUserText(firstUserMessage);
  if (!rawText) {
    return 'needsRouting';
  }

  const normalized = normalizeForRouting(rawText);

  if (normalized.startsWith('yes')) {
    return 'hasIdea';
  }

  if (normalized.startsWith('not yet')) {
    return 'noIdea';
  }

  throw new Error('Invalid route');
}

function streamHasIdeaAgent(
  incomingMessages: UIMessage[]
): Response | Promise<Response> {
  const baseResponse = hasIdeaAgent.stream({
    messages: convertToModelMessages(includeContext(incomingMessages)),
    providerOptions: {
      reasoning: {
        effort: 'low',
      },
    } satisfies OpenRouterProviderOptions,
  });

  const uiResponse = baseResponse.toUIMessageStreamResponse();
  const headers = cors(uiResponse.headers);
  return new Response(uiResponse.body, {
    status: uiResponse.status,
    headers,
  });
}

function streamNoIdeaAgent(incomingMessages: UIMessage[]) {
  const stream = createUIMessageStream<AeryUIMessage>({
    execute: async ({ writer }) => {
      const baseResponse = noIdeaAgent.stream({
        messages: convertToModelMessages(includeContext(incomingMessages)),
        providerOptions: {
          reasoning: {
            effort: 'medium',
          },
        } satisfies OpenRouterProviderOptions,
      });

      writer.merge(baseResponse.toUIMessageStream());
    },
  });

  return createUIMessageStreamResponse({
    stream,
  });
}

export const streamIdeationChat = httpAction(async (ctx, request) => {
  await ctx.runQuery(api.users.queries.me);

  // TODO: Record rate-limiting

  const { messages: incomingMessages }: { messages: UIMessage[] } =
    await request.json();

  const route = determineRoute(incomingMessages);

  if (route === 'hasIdea') {
    return streamHasIdeaAgent(incomingMessages);
  } else if (route === 'noIdea') {
    return streamNoIdeaAgent(incomingMessages);
  } else {
    throw new Error('Invalid route');
  }
});
