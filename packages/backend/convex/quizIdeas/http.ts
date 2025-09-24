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
import { type InferUITools } from 'ai';

type ConversationRoute = 'needsRouting' | 'hasIdea' | 'noIdea';
export type CreateQuizFlowToolSet = InferUITools<typeof createQuizFlowToolSet>;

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

function determineRoute(
  messages: ReadonlyArray<UIMessage<never, never, CreateQuizFlowToolSet>>
): ConversationRoute {
  const message = messages.at(0);
  if (!message) {
    return 'needsRouting';
  }

  const userAnswer = message.parts?.find(
    p => p.type === 'tool-createMultipleChoiceMessageTool'
  )?.output?.chosenOption;

  if (!userAnswer) {
    return 'needsRouting';
  }

  const normalized = userAnswer.toLowerCase();

  if (normalized.startsWith('yes')) {
    return 'hasIdea';
  }

  if (normalized.startsWith('no')) {
    return 'noIdea';
  }

  throw new Error('Invalid route');
}

function streamHasIdeaAgent(
  incomingMessages: UIMessage<never, never, CreateQuizFlowToolSet>[],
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
  incomingMessages: UIMessage<never, never, CreateQuizFlowToolSet>[],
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

  const {
    messages: incomingMessages,
  }: { messages: UIMessage<never, never, CreateQuizFlowToolSet>[] } =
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
