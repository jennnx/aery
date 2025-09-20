import { convertToModelMessages, streamText } from 'ai';
import type { UIMessage } from 'ai';
import { httpAction } from '../_generated/server';
import { openai } from '@ai-sdk/openai';
import { api } from '../_generated/api';

export const streamIdeationChat = httpAction(async (ctx, request) => {
  await ctx.runQuery(api.users.queries.me);

  // TODO: Record rate-limiting

  const { messages }: { messages: UIMessage[] } = await request.json();

  const result = streamText({
    model: openai('gpt-4o-mini'),
    system: 'You are a helpful assistant.',
    messages: convertToModelMessages(messages),
  });

  const baseResponse = result.toUIMessageStreamResponse();
  const headers = new Headers(baseResponse.headers);
  headers.set('Access-Control-Allow-Origin', process.env.CLIENT_ORIGIN!);
  headers.set('Access-Control-Allow-Credentials', 'true');
  headers.set('Vary', 'origin');
  return new Response(baseResponse.body, {
    status: baseResponse.status,
    headers,
  });
});
