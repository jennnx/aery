import { httpAction } from '../_generated/server';
import { getHttpUserOrNull } from '../users/permissions';
import { ai } from '../lib/ai';
import { cors } from '../utils/cors';
import { Experimental_Agent as Agent, convertToModelMessages } from 'ai';
import { onboardingPrompt } from './prompts';
import {
  checkUrlToolName,
  createCheckUrlTool,
  confirmOnboardingQuizTool,
  confirmOnboardingQuizToolName,
  saveCustomBusinessInformationTool,
  saveCustomBusinessInformationToolName,
  startResearchSilentlyTool,
  startResearchSilentlyToolName,
} from '@aery/ai';
import type { InferUITools, UIMessage } from 'ai';

const onboardingTools = {
  [checkUrlToolName]: createCheckUrlTool(process.env.EXA_API_KEY!),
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
  const {
    messages,
  }: { messages: UIMessage<unknown, never, OnboardingToolSet>[] } =
    await request.json();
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
