import type { OpenRouterProviderOptions } from '@aery/ai';
import type { UIMessage } from 'ai';
import { Experimental_Agent as Agent, convertToModelMessages } from 'ai';
import { api } from '../_generated/api';
import { httpAction } from '../_generated/server';
import { ai } from '../lib/ai';
import { includeContext } from '../lib/ui_context';
import { getHttpUserOrNull } from '../users/permissions';
import { cors } from '../utils/cors';
import { noIdeaPrompt, yesIdeaPrompt } from './prompts';
import { createQuizIdeasToolSet, type QuizIdeasToolSet } from './tools';

type QuizFlow = 'hasIdea' | 'noIdea';

const createYesIdeaAgent = ({
  businessName,
  businessSummary,
}: {
  businessName: string;
  businessSummary: string;
}) =>
  new Agent({
    model: ai.model('GPT_5_2_CHAT'),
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
    model: ai.model('GPT_5_2_CHAT'),
    system: noIdeaPrompt({ businessName, businessSummary }),
    tools: createQuizIdeasToolSet,
  });

function streamHasIdeaAgent(
  incomingMessages: UIMessage<unknown, never, QuizIdeasToolSet>[],
  userId: string,
  businessName: string,
  businessSummary: string,
  request: Request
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

  const headers = cors(responseStream.headers, request);
  return new Response(responseStream.body, {
    status: responseStream.status,
    headers,
  });
}

function streamNoIdeaAgent(
  incomingMessages: UIMessage<unknown, never, QuizIdeasToolSet>[],
  userId: string,
  businessName: string,
  businessSummary: string,
  request: Request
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

  const headers = cors(responseStream.headers, request);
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
  const result = await ctx.runQuery(api.businessProfiles.queries.getActiveBusinessProfileSummary);

  if (result == null) {
    return new Response('No active business profile', { status: 400 });
  }

  // TODO: Record rate-limiting

  const body = (await request.json()) as {
    messages: UIMessage<unknown, never, QuizIdeasToolSet>[];
    flow: QuizFlow;
  };
  const { messages: incomingMessages, flow } = body;

  // Route based on the flow parameter from the client
  if (flow === 'hasIdea') {
    return streamHasIdeaAgent(
      incomingMessages,
      typeof userId === 'string' ? userId : 'UNKNOWN',
      result.name,
      result.summary ?? 'No summary available',
      request
    );
  }

  // Default to noIdea flow
  return streamNoIdeaAgent(
    incomingMessages,
    typeof userId === 'string' ? userId : 'UNKNOWN',
    result.name,
    result.summary ?? 'No summary available',
    request
  );
});
