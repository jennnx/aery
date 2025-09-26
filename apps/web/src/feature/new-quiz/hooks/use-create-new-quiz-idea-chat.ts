import { useMemo, useCallback } from 'react';
import {
  useChat,
  type UseChatOptions,
  type UseChatHelpers,
} from '@ai-sdk/react';
import { useAuth } from '@workos-inc/authkit-react';

import { createAuthedChatTransport } from '@aery/ai';
import {
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIMessage,
} from 'ai';
import type { QuizIdeasToolSet } from '@aery/backend/types';

export type NewQuizIdeaMessage = UIMessage<unknown, never, QuizIdeasToolSet>;

type AeryChatOptions = Omit<UseChatOptions<NewQuizIdeaMessage>, 'transport'> & {
  initialMessages: NewQuizIdeaMessage[];
};

export function useNewQuizIdeaChat({
  initialMessages,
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
    [base, getAccessToken]
  );

  const sendAutomaticallyWhen = lastAssistantMessageIsCompleteWithToolCalls;

  const chat = useChat<NewQuizIdeaMessage>({
    ...opts,
    transport,
    messages: initialMessages ?? [],
    sendAutomaticallyWhen,
  });

  const ready = !authLoading && chat.status === 'ready';

  type ChatSendMessageArgs = Parameters<typeof chat.sendMessage>[0];

  const sendMessage = useCallback(
    async (args?: ChatSendMessageArgs) => {
      if (!args) {
        await chat.sendMessage(args);
        return;
      }

      if ('text' in args && typeof args.text === 'string') {
        await chat.sendMessage(args);
        return;
      }

      await chat.sendMessage(args);
    },
    [chat]
  );

  return {
    ...chat,
    sendMessage,
    ready,
  };
}
