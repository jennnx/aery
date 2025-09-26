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
  createMultipleChoiceMessageTool,
  urlValidatorTool,
  finishProfileFlowTool,
  fetchToolName,
} from '@aery/ai';

export const profileFlowToolSet = {
  // Common UI tools
  createMultipleChoiceMessageTool,
  // Shared fetch tool bound with EXA key via backend lib/ai
  [fetchToolName]: globalTools.fetch!,
  // Flow-specific terminal tool
  urlValidatorTool,
  finishProfileFlowTool,
};

export type ProfileFlowToolSet = InferUITools<typeof profileFlowToolSet>;

const profileAgent = new Agent({
  model: ai.defaultModel(),
  system: `
You are Aery's Business Profiling Assistant.
Your job is to quickly capture the business website, verify it, fetch context, summarize, and confirm.
Guidelines:
- Keep replies short (one sentence).
- Use tools to drive the flow; avoid rhetorical questions.
Process:
  1) Start by responding to the user. Make sure you greet them with a message before calling any tools.
  2) Display urlValidatorTool to capture/validate the business URL.
  3) If validation passes (hasUrl=true and exists=true), call fetch with { subpages: 0 }. Use the returned content to craft a single-sentence description of the business in plain English.
  4) Ask the user to confirm the summary (yes/no). Keep it concise.
  5) If the user confirms, call finishProfileFlowTool with the summary.

  Note: If they do not have a website or the website is not valid, call finishProfileFlowTool with the summary "No website provided".
`,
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
