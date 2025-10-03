import { Experimental_Agent as Agent, convertToModelMessages } from 'ai';
import { includeContext } from '../lib/ui_context';

import type { UIMessage } from 'ai';
import { httpAction } from '../_generated/server';
import { getHttpUserOrNull } from '../users/permissions';
import { api } from '../_generated/api';
import { type QuizIdeasToolSet } from './tools';
import { noIdeaPrompt, yesIdeaPrompt } from './prompts';
import { cors } from '../utils/cors';
import { ai } from '../lib/ai';
import { type OpenRouterProviderOptions } from '@aery/ai';
import { createQuizIdeasToolSet } from './tools';

type ConversationRoute = 'needsRouting' | 'hasIdea' | 'noIdea';

const createYesIdeaAgent = ({
  businessName,
  businessSummary,
}: {
  businessName: string;
  businessSummary: string;
}) =>
  new Agent({
    model: ai.defaultModel(),
    system: yesIdeaPrompt({ businessName, businessSummary }),
    tools: createQuizIdeasToolSet,
  });

const createNoIdeaAgent = ({
  businessName,
  businessSummary,
}: {
  businessName: string;
  businessSummary: string;
}) =>
  new Agent({
    model: ai.defaultModel(),
    system: noIdeaPrompt({ businessName, businessSummary }),
    tools: createQuizIdeasToolSet,
  });

function determineRoute(
  messages: ReadonlyArray<UIMessage<unknown, never, QuizIdeasToolSet>>
): ConversationRoute {
  const message = messages.at(0);
  if (!message) {
    return 'needsRouting';
  }

  const userAnswer = message.parts?.find(
    p => p.type === `tool-createMultipleChoiceMessageTool`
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
  incomingMessages: UIMessage<unknown, never, QuizIdeasToolSet>[],
  userId: string,
  businessName: string,
  businessSummary: string
): Response | Promise<Response> {
  const hasIdeaAgent = createYesIdeaAgent({
    businessName,
    businessSummary,
  });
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
  incomingMessages: UIMessage<unknown, never, QuizIdeasToolSet>[],
  userId: string,
  businessName: string,
  businessSummary: string
): Response {
  const noIdeaAgent = createNoIdeaAgent({
    businessName,
    businessSummary,
  });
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
  const user = await getHttpUserOrNull(ctx);
  if (!user) {
    return new Response('Unauthorized', { status: 401 });
  }
  const userId = user.workosUserId;
  const result = await ctx.runQuery(
    api.businessProfiles.queries.getActiveBusinessProfileSummary
  );

  if (result == null) {
    return new Response('No active business profile', { status: 400 });
  }

  // TODO: Record rate-limiting

  const {
    messages: incomingMessages,
  }: { messages: UIMessage<unknown, never, QuizIdeasToolSet>[] } =
    await request.json();

  const route = determineRoute(incomingMessages);

  if (route === 'hasIdea') {
    return streamHasIdeaAgent(
      incomingMessages,
      typeof userId === 'string' ? userId : 'UNKNOWN',
      result.name,
      result.summary ?? 'No summary available'
    );
  } else if (route === 'noIdea') {
    return streamNoIdeaAgent(
      incomingMessages,
      typeof userId === 'string' ? userId : 'UNKNOWN',
      result.name,
      result.summary ?? 'No summary available'
    );
  }

  // Typescript happy
  throw new Error('Invalid route');
});
