import { Experimental_Agent as Agent, convertToModelMessages } from 'ai';
import { includeContext } from '../lib/ui-context';

import type { UIMessage } from 'ai';
import { httpAction } from '../_generated/server';
import { createChatModel } from '@aery/ai';
import { api } from '../_generated/api';
import { createQuizFromDetailsTool } from './tools';
import type { OpenRouterProviderOptions } from '@aery/ai';
import { yesIdeaPrompt } from './prompts';

type ConversationRoute = 'needsRouting' | 'hasIdea' | 'noIdea';

const hasIdeaAgent = new Agent({
  model: createChatModel({ apiKey: process.env.OPENROUTER_API_KEY! }),
  system: yesIdeaPrompt(),
  tools: {
    createQuizFromDetails: createQuizFromDetailsTool,
  },
});

const noIdeaAgent = new Agent({
  model: createChatModel({ apiKey: process.env.OPENROUTER_API_KEY! }),
  system: `You are Aery's supportive assistant. The creator doesn't have a quiz idea yet.
Respond with a concise, empathetic note encouraging them to return once inspiration strikes and optionally offer one actionable suggestion for finding ideas.
Keep the reply to at most two short sentences. Make sure to clarify that you cannot help with brainstorming.`,
});

const routingAgent = new Agent({
  model: createChatModel({ apiKey: process.env.OPENROUTER_API_KEY! }),
  system: `You are the routing guard for Aery's quiz ideation chat.
Kindly remind the creator to answer whether they already have a quiz idea or need help brainstorming by choosing one of the provided options.
Do not advance the conversation until they respond to that question.`,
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

  return 'needsRouting';
}

export const streamIdeationChat = httpAction(async (ctx, request) => {
  await ctx.runQuery(api.users.queries.me);

  // TODO: Record rate-limiting

  const { messages: incomingMessages }: { messages: UIMessage[] } =
    await request.json();

  const route = determineRoute(incomingMessages);

  const agent =
    route === 'hasIdea'
      ? hasIdeaAgent
      : route === 'noIdea'
        ? noIdeaAgent
        : routingAgent;

  const baseResponse = agent.stream({
    messages: convertToModelMessages(includeContext(incomingMessages)),
    providerOptions: {
      reasoning: {
        effort: 'low',
      },
    } satisfies OpenRouterProviderOptions,
  });

  const uiResponse = baseResponse.toUIMessageStreamResponse();
  const headers = new Headers(uiResponse.headers);
  headers.set('Access-Control-Allow-Origin', process.env.CLIENT_ORIGIN!);
  headers.set('Access-Control-Allow-Credentials', 'true');
  headers.set('Vary', 'origin');
  return new Response(uiResponse.body, {
    status: uiResponse.status,
    headers,
  });
});

// helpers moved to ../lib/ui-context
