import { createAuthedChatTransport } from '@aery/ai';
import type { QuizIdeasToolSet } from '@aery/backend/types';
import { type UseChatHelpers, type UseChatOptions, useChat } from '@ai-sdk/react';
import { useAuth } from '@workos-inc/authkit-react';
import { lastAssistantMessageIsCompleteWithToolCalls, type UIMessage } from 'ai';
import { useCallback, useMemo } from 'react';
import type { QuizFlow } from '../components/quiz-flow-selection';

export type NewQuizIdeaMessage = UIMessage<unknown, never, QuizIdeasToolSet>;

type AeryChatOptions = Omit<UseChatOptions<NewQuizIdeaMessage>, 'transport'> & {
  initialMessages: NewQuizIdeaMessage[];
  flow: QuizFlow;
};

export function useNewQuizIdeaChat({
  initialMessages,
  flow,
  ...opts
}: AeryChatOptions): UseChatHelpers<NewQuizIdeaMessage> & {
  ready: boolean;
} {
  const { getAccessToken, isLoading: authLoading } = useAuth();

  const base = import.meta.env?.VITE_CONVEX_REQUEST_URL as string | undefined;
  if (!base) throw new Error('VITE_CONVEX_REQUEST_URL is missing. Set it.');

  const transport = useMemo(
    () =>
      createAuthedChatTransport({
        baseUrl: base,
        path: '/ideate/chat',
        getAccessToken,
      }),
    [getAccessToken]
  );

  const sendAutomaticallyWhen = lastAssistantMessageIsCompleteWithToolCalls;

  // Body to pass with each request - includes the flow so server knows which agent to use
  const bodyWithFlow = useMemo(() => ({ flow }), [flow]);

  const chat = useChat<NewQuizIdeaMessage>({
    ...opts,
    transport,
    messages: initialMessages ?? [],
    sendAutomaticallyWhen,
    // Pass the flow to the server with each request
    body: bodyWithFlow,
  } as Parameters<typeof useChat<NewQuizIdeaMessage>>[0]);

  const ready = !authLoading && chat.status === 'ready';

  type ChatSendMessageArgs = Parameters<typeof chat.sendMessage>[0];

  const sendMessage = useCallback(
    async (args?: ChatSendMessageArgs) => {
      // Pass the flow in the body with every message
      await chat.sendMessage(args, { body: bodyWithFlow });
    },
    [chat, bodyWithFlow]
  );

  return {
    ...chat,
    sendMessage,
    ready,
  };
}
