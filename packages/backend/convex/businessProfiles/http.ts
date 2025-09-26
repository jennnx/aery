import {
  Experimental_Agent as Agent,
  convertToModelMessages,
  type UIMessage,
  type InferUITools,
  stepCountIs,
} from 'ai';
import { httpAction } from '../_generated/server';
import { includeContext } from '../lib/ui_context';
import { cors } from '../utils/cors';
import { ai } from '../lib/ai';
import { api } from '../_generated/api';
import {
  type OpenRouterProviderOptions,
  createMultipleChoiceMessageTool,
  urlValidatorTool,
} from '@aery/ai';

export const profileFlowToolSet = {
  createMultipleChoiceMessageTool,
  urlValidatorTool,
};

export type ProfileFlowToolSet = InferUITools<typeof profileFlowToolSet>;

const profileAgent = new Agent({
  model: ai.defaultModel(),
  system: [
    "You are Aery's Business Profiling Assistant.",
    'Goal: collect the business website URL, validate it, and acknowledge concisely.',
    'Guidelines:',
    '- Keep replies short (one sentence).',
    '- Use tools to drive the flow; do not ask rhetorical questions.',
    '- Steps:',
    '  1) Always start by replying to the user and sending a greeting message, before calling any tools.',
    '  2) Show urlValidatorTool to capture/validate the website.',
    '  3) Acknowledge the result in one short line (no extra steps yet).',
  ].join('\n'),
  tools: {
    createMultipleChoiceMessageTool,
    urlValidatorTool,
  },
  stopWhen: stepCountIs(3),
});

export const streamProfileChat = httpAction(async (ctx, request) => {
  const { workosUserId: userId } = await ctx.runQuery(api.users.queries.me);

  const {
    messages,
  }: { messages: UIMessage<unknown, never, ProfileFlowToolSet>[] } =
    await request.json();

  const responseStream = profileAgent
    .stream({
      messages: convertToModelMessages(includeContext(messages)),
      providerOptions: {
        openrouter: {
          user: typeof userId === 'string' ? userId : 'UNKNOWN',
          reasoning: { enabled: false, max_tokens: 0 },
        } satisfies OpenRouterProviderOptions,
      },
    })
    .toUIMessageStreamResponse();

  const headers = cors(responseStream.headers);
  return new Response(responseStream.body, {
    status: responseStream.status,
    headers,
  });
});
