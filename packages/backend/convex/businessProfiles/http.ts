import {
  Experimental_Agent as Agent,
  convertToModelMessages,
  type UIMessage,
  type InferUITools,
} from 'ai';
import { httpAction } from '../_generated/server';
import { includeContext } from '../lib/ui_context';
import { cors } from '../utils/cors';
import { ai } from '../lib/ai';
import { api } from '../_generated/api';
import { type OpenRouterProviderOptions } from '@aery/ai';
import { createMultipleChoiceMessageTool } from '../quizIdeas/tools';

export const profileFlowToolSet = {
  createMultipleChoiceMessageTool,
};

export type ProfileFlowToolSet = InferUITools<typeof profileFlowToolSet>;

const profileAgent = new Agent({
  model: ai.defaultModel(),
  system:
    'You are a helpful assistant guiding the user to create a business profile. Keep responses concise and friendly.',
  tools: {
    createMultipleChoiceMessageTool,
  },
});

export const streamProfileChat = httpAction(async (ctx, request) => {
  const { workosUserId: userId } = await ctx.runQuery(api.users.queries.me);

  const {
    messages,
  }: { messages: UIMessage<never, never, ProfileFlowToolSet>[] } =
    await request.json();

  const responseStream = profileAgent
    .stream({
      messages: convertToModelMessages(includeContext(messages)),
      providerOptions: {
        openrouter: {
          user: typeof userId === 'string' ? userId : 'UNKNOWN',
          reasoning: { effort: 'low' },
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
