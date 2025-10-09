import type { OpenRouterProviderOptions } from '@aery/ai';
import { convertToModelMessages, streamText } from 'ai';
import { internal } from '../../_generated/api';
import type { Id } from '../../_generated/dataModel';
import { httpAction } from '../../_generated/server';
import { ai } from '../../lib/ai';
import { getHttpUserOrNull } from '../../users/permissions';
import { cors } from '../../utils/cors';
import type { EditorContextPayload, EditorUIMessage } from './types';

export const streamQuizEditorChat = httpAction(async (ctx, request) => {
  const user = await getHttpUserOrNull(ctx);
  if (!user) {
    return new Response('Unauthorized', { status: 401 });
  }

  const body = (await request.json()) as {
    messages: EditorUIMessage[];
    chatId: Id<'quizEditChats'>;
    context: EditorContextPayload;
  };
  const { messages, chatId, context } = body;

  // TODO: Task #5 - Check for universal context changes and inject context updates
  // await handleContextInvalidation(ctx, chatId, context);
  void context; // Used in Task #5

  // save user message first
  const userMessage = messages.at(-1);

  if (!userMessage) {
    return new Response('No user message', { status: 400 });
  }

  const { id: _unused_id_1, ...messageWithoutId } = userMessage;

  await ctx.runMutation(internal.quizzes.editor.mutations.insertMessage, {
    chatId,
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
      await ctx.runMutation(internal.quizzes.editor.mutations.updateChatTotalTokenCount, {
        chatId,
        totalTokenCount: output.totalUsage.totalTokens ?? 0,
      });
    },
  }).toUIMessageStreamResponse<EditorUIMessage>({
    onFinish: async output => {
      const latestMessage = output.messages?.at(-1);

      if (!latestMessage) {
        return;
      }

      const { id: _unused_id_2, ...messageWithoutId } = latestMessage;

      // Save assistant message
      await ctx.runMutation(internal.quizzes.editor.mutations.insertMessage, {
        chatId,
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
