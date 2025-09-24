import { Experimental_Agent as Agent, convertToModelMessages } from 'ai';
import { includeContext } from '../lib/ui_context';

import type { UIMessage } from 'ai';
import { httpAction } from '../_generated/server';
import { api } from '../_generated/api';
import {
  createQuizFromDetailsTool,
  createQuizIdeationChooseGoalMessageTool,
  createMultipleChoiceMessageTool,
} from './tools';
import { noIdeaPrompt, yesIdeaPrompt } from './prompts';
import { cors } from '../utils/cors';
import { ai } from '../lib/ai';
import { type OpenRouterProviderOptions } from '@aery/ai';

type ConversationRoute = 'needsRouting' | 'hasIdea' | 'noIdea';

export const createQuizFlowToolSet = {
  createQuizFromDetailsTool,
  createQuizIdeationChooseGoalMessageTool,
  createMultipleChoiceMessageTool,
};

const hasIdeaAgent = new Agent({
  model: ai.defaultModel(),
  system: yesIdeaPrompt(),
  tools: {
    createQuizFromDetailsTool,
    createMultipleChoiceMessageTool,
  },
});

const noIdeaAgent = new Agent({
  model: ai.defaultModel(),
  system: noIdeaPrompt(),
  tools: {
    createQuizIdeationChooseGoalMessageTool,
    createMultipleChoiceMessageTool,
  },
});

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
  incomingMessages: UIMessage[],
  userId: string
): Response | Promise<Response> {
  const responseStream = hasIdeaAgent
    .stream({
      messages: convertToModelMessages(includeContext(incomingMessages)),
      providerOptions: {
        openrouter: {
          user: userId,
          reasoning: {
            effort: 'low',
          },
        } satisfies OpenRouterProviderOptions,
      },
    })
    .toUIMessageStreamResponse();

  const headers = cors(responseStream.headers);
  return new Response(responseStream.body, {
    status: responseStream.status,
    headers,
  });
}

function streamNoIdeaAgent(
  incomingMessages: UIMessage[],
  userId: string
): Response {
  const responseStream = noIdeaAgent
    .stream({
      messages: convertToModelMessages(includeContext(incomingMessages)),
      providerOptions: {
        openrouter: {
          user: userId,
        },
      },
    })
    .toUIMessageStreamResponse();

  const headers = cors(responseStream.headers);
  return new Response(responseStream.body, {
    status: responseStream.status,
    headers,
  });
}

export const streamIdeationChat = httpAction(async (ctx, request) => {
  const { workosUserId: userId } = await ctx.runQuery(api.users.queries.me);

  // TODO: Record rate-limiting

  const { messages: incomingMessages }: { messages: UIMessage[] } =
    await request.json();

  const route = determineRoute(incomingMessages);

  if (route === 'hasIdea') {
    return streamHasIdeaAgent(
      incomingMessages,
      typeof userId === 'string' ? userId : 'UNKNOWN'
    );
  } else if (route === 'noIdea') {
    return streamNoIdeaAgent(
      incomingMessages,
      typeof userId === 'string' ? userId : 'UNKNOWN'
    );
  }

  // Typescript happy
  throw new Error('Invalid route');
});
