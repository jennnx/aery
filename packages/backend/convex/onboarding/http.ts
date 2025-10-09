import {
  checkUrlToolName,
  confirmOnboardingQuizTool,
  confirmOnboardingQuizToolName,
  createCheckUrlTool,
  saveCustomBusinessInformationTool,
  saveCustomBusinessInformationToolName,
  startResearchSilentlyTool,
  startResearchSilentlyToolName,
} from '@aery/ai';
import type { InferUITools, UIMessage } from 'ai';
import { Experimental_Agent as Agent, convertToModelMessages } from 'ai';
import { httpAction } from '../_generated/server';
import { ai } from '../lib/ai';
import { env } from '../lib/env';
import { getHttpUserOrNull } from '../users/permissions';
import { cors } from '../utils/cors';
import { onboardingPrompt } from './prompts';

const onboardingTools = {
  [checkUrlToolName]: createCheckUrlTool(env.EXA_API_KEY),
  [startResearchSilentlyToolName]: startResearchSilentlyTool,
  [saveCustomBusinessInformationToolName]: saveCustomBusinessInformationTool,
  [confirmOnboardingQuizToolName]: confirmOnboardingQuizTool,
};

export type OnboardingToolSet = InferUITools<typeof onboardingTools>;

const onboardingAgent = new Agent({
  model: ai.defaultModel(),
  system: onboardingPrompt,
  tools: onboardingTools,
});

export const streamOnboardingChat = httpAction(async (ctx, request) => {
  const user = await getHttpUserOrNull(ctx);
  if (!user) {
    return new Response('Unauthorized', { status: 401 });
  }
  const body = (await request.json()) as {
    messages: UIMessage<unknown, never, OnboardingToolSet>[];
  };
  const { messages } = body;
  const responseStream = onboardingAgent
    .stream({
      messages: convertToModelMessages(messages),
    })
    .toUIMessageStreamResponse();
  const headers = cors(responseStream.headers);

  return new Response(responseStream.body, {
    status: responseStream.status,
    headers,
  });
});
