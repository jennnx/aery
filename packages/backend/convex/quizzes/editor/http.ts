import { convertToModelMessages, streamText } from 'ai';
import { httpAction } from '../../_generated/server';
import { getHttpUserOrNull } from '../../users/permissions';
import type { EditorUIMessage } from './types';
import { cors } from '../../utils/cors';
import { ai } from '../../lib/ai';
import type { OpenRouterProviderOptions } from '@aery/ai';
import { internal } from '../../_generated/api';
import type { Id } from '../../_generated/dataModel';

export const streamQuizEditorChat = httpAction(async (ctx, request) => {
  const user = await getHttpUserOrNull(ctx);
  if (!user) {
    return new Response('Unauthorized', { status: 401 });
  }

  const {
    messages,
    chatId,
  }: { messages: EditorUIMessage[]; chatId: Id<'quizEditChats'> } =
    await request.json();

  // save user message first
  const userMessage = messages.at(-1);

  if (!userMessage) {
    return new Response('No user message', { status: 400 });
  }

  const { id, ...messageWithoutId } = userMessage;

  await ctx.runMutation(internal.quizzes.editor.mutations.insertMessage, {
    chatId: chatId,
    message: messageWithoutId,
  });

  const responseStream = streamText({
    model: ai.defaultModel(),
    messages: convertToModelMessages(messages),
    providerOptions: {
      openrouter: {
        user: user.workosUserId,
        reasoning: {
          effort: 'low',
        },
      } satisfies OpenRouterProviderOptions,
    },
    onFinish: async output => {
      await ctx.runMutation(
        internal.quizzes.editor.mutations.updateChatTotalTokenCount,
        {
          chatId: chatId,
          totalTokenCount: output.totalUsage.totalTokens ?? 0,
        }
      );
    },
  }).toUIMessageStreamResponse<EditorUIMessage>({
    onFinish: async output => {
      const latestMessage = output.messages?.at(-1);

      if (!latestMessage) {
        return;
      }

      const { id, ...messageWithoutId } = latestMessage;

      // Save assistant message
      await ctx.runMutation(internal.quizzes.editor.mutations.insertMessage, {
        chatId: chatId,
        message: messageWithoutId,
      });
    },
  });

  const headers = cors(responseStream.headers);

  return new Response(responseStream.body, {
    status: responseStream.status,
    headers,
  });
});
