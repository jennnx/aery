import {
  completeManualProfilingTool,
  completeManualProfilingToolName,
  fetchToolName,
  type OpenRouterProviderOptions,
  startResearchTool,
  startResearchToolName,
  urlValidatorTool,
  urlValidatorToolName,
} from '@aery/ai';
import {
  Experimental_Agent as Agent,
  convertToModelMessages,
  type InferUITools,
  stepCountIs,
  type UIMessage,
} from 'ai';
import { httpAction } from '../_generated/server';
import { ai, tools as globalTools } from '../lib/ai';
import { includeContext } from '../lib/ui_context';
import { getHttpUserOrNull } from '../users/permissions';
import { cors } from '../utils/cors';
import { profileFlowPrompt } from './prompts';

export const profileFlowToolSet = {
  // Shared fetch tool bound with EXA key via backend lib/ai
  [fetchToolName]: globalTools.fetch,
  // Flow-specific tools
  [urlValidatorToolName]: urlValidatorTool,
  [startResearchToolName]: startResearchTool,
  [completeManualProfilingToolName]: completeManualProfilingTool,
};

export type ProfileFlowToolSet = InferUITools<typeof profileFlowToolSet>;

const profileAgent = new Agent({
  model: ai.model('GPT_5_2_CHAT'),
  system: profileFlowPrompt,
  tools: profileFlowToolSet,
  stopWhen: stepCountIs(6),
});

export const streamProfileChat = httpAction(async (ctx, request) => {
  const user = await getHttpUserOrNull(ctx);
  if (!user) {
    return new Response('Unauthorized', { status: 401 });
  }
  const userId = user.workosUserId;

  const body = (await request.json()) as {
    messages: UIMessage<unknown, never, ProfileFlowToolSet>[];
  };
  const { messages } = body;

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

  const headers = cors(responseStream.headers, request);
  return new Response(responseStream.body, {
    status: responseStream.status,
    headers,
  });
});
