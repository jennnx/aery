import type { OpenRouterProviderOptions } from '@aery/ai';
import { convertToModelMessages, streamText } from 'ai';
import { internal } from '../../_generated/api';
import type { Id } from '../../_generated/dataModel';
import { httpAction } from '../../_generated/server';
import { ai } from '../../lib/ai';
import { getHttpUserOrNull } from '../../users/permissions';
import { cors } from '../../utils/cors';
import type { EditorUIMessage } from './types';

export const streamQuizEditorChat = httpAction(async (ctx, request) => {
  const user = await getHttpUserOrNull(ctx);
  if (!user) {
    return new Response('Unauthorized', { status: 401 });
  }

  const body = (await request.json()) as {
    messages: EditorUIMessage[];
    chatId: Id<'quizEditChats'>;
  };
  const { messages, chatId } = body;

  // Validate we have a user message
  const userMessage = messages.at(-1);
  if (!userMessage) {
    return new Response('No user message', { status: 400 });
  }

  // Get chat to find quiz and business profile
  const chat = await ctx.runQuery(internal.quizzes.editor.queries.getChat, {
    chatId,
  });

  if (!chat) {
    return new Response('Chat not found', { status: 404 });
  }

  // Get quiz to find business profile (direct db access in http action)
  const quiz = await ctx.runQuery(internal.quizzes.editor.queries.getQuizForContext, {
    quizId: chat.quizId,
  });

  if (!quiz) {
    return new Response('Quiz not found', { status: 404 });
  }

  // Prepare user message with universal context injection
  const userContent =
    userMessage.role === 'user' && userMessage.parts?.[0]?.type === 'text'
      ? userMessage.parts[0].text
      : '';

  const preparedMessage = await ctx.runQuery(
    internal.quizzes.editor.context_injection.prepareUserMessageWithUniversalContext,
    {
      chatId,
      quizId: chat.quizId,
      businessProfileId: quiz.businessProfileId,
      userMessage: userContent,
    }
  );

  // Update the user message with injected context if any
  const finalUserMessage = {
    ...userMessage,
    parts: [{ type: 'text' as const, text: preparedMessage.message }],
  };

  // Update messages array with the modified user message
  const messagesWithInjection = [...messages.slice(0, -1), finalUserMessage];

  // Save the original user message (not the injected version)
  const { id: _unused_id_1, ...messageWithoutId } = userMessage;
  await ctx.runMutation(internal.quizzes.editor.mutations.insertMessage, {
    chatId,
    message: messageWithoutId,
  });

  const responseStream = streamText({
    model: ai.defaultModel(),
    messages: convertToModelMessages(messagesWithInjection),
    providerOptions: {
      openrouter: {
        user: user.workosUserId,
        reasoning: {
          effort: 'low',
        },
      } satisfies OpenRouterProviderOptions,
    },
    onFinish: async output => {
      // Update total token count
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
