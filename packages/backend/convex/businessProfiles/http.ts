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
import { ai, tools as globalTools } from '../lib/ai';
import { api } from '../_generated/api';
import {
  type OpenRouterProviderOptions,
  urlValidatorTool,
  startResearchTool,
  fetchToolName,
  urlValidatorToolName,
  startResearchToolName,
} from '@aery/ai';
import { profileFlowPrompt } from './prompts';

export const profileFlowToolSet = {
  // Shared fetch tool bound with EXA key via backend lib/ai
  [fetchToolName]: globalTools.fetch!,
  // Flow-specific terminal tool
  [urlValidatorToolName]: urlValidatorTool,
  [startResearchToolName]: startResearchTool,
};

export type ProfileFlowToolSet = InferUITools<typeof profileFlowToolSet>;

const profileAgent = new Agent({
  model: ai.defaultModel(),
  system: profileFlowPrompt,
  tools: profileFlowToolSet,
  stopWhen: stepCountIs(6),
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
