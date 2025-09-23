import {
  Experimental_Agent as Agent,
  convertToModelMessages,
  stepCountIs,
  tool,
} from 'ai';
import type { UIMessage } from 'ai';
import { httpAction } from '../_generated/server';
import { createChatModel } from '@aery/ai';
import { api } from '../_generated/api';
import { z } from 'zod';

type ConversationRoute = 'needsRouting' | 'hasIdea' | 'noIdea';

const readyTool = tool({
  description:
    'Signal that the user has provided enough detail about their quiz idea to move forward with creation.',
  inputSchema: z.object({
    summary: z
      .string()
      .min(1)
      .describe('Concise summary of the quiz concept, audience, and goals.'),
  }),
  async execute({ summary }: { summary: string }) {
    // For now we simply acknowledge the call; later we can persist this
    // information to drafts or analytics.
    return {
      acknowledged: true,
      summary,
    };
  },
});

const hasIdeaAgent = new Agent({
  model: createChatModel({ apiKey: process.env.OPENROUTER_API_KEY! }),
  stopWhen: stepCountIs(10),
  system: `You are Aery's quiz kickoff co-pilot. The creator already has a quiz idea. This is a marketing lead-gen quiz, not an academic quiz.
Gather crisp, conversion-minded detail: goal, target audience, offer, tone, must-ask questions, and lead capture requirements.
Ask short, focused follow ups one at a time. Only call the markReady tool once you have enough to begin production or when the user explicitly says they are done.
When you invoke markReady, include a bullet-style summary of everything you captured and any remaining open questions. After the tool returns, let the user know you're ready to move forward.`,
  tools: {
    markReady: readyTool,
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

  if (normalized.startsWith('not yet') || normalized.startsWith('no')) {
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
    messages: convertToModelMessages(incomingMessages),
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
