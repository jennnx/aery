import { useMemo, useCallback } from 'react';
import {
  useChat,
  type UseChatOptions,
  type UseChatHelpers,
} from '@ai-sdk/react';
import { useAuth } from '@workos-inc/authkit-react';

import { createAuthedChatTransport } from '../utils/chat-transport';
import {
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIMessage,
} from 'ai';
import type { CreateQuizFlowToolSet } from '@aery/backend/types';

export type NewQuizIdeaMessage = UIMessage<never, never, CreateQuizFlowToolSet>;

type AeryChatOptions = Omit<UseChatOptions<NewQuizIdeaMessage>, 'transport'> & {
  path: string; // "/ideate/chat"
  initialMessages: NewQuizIdeaMessage[];
  sendAutomaticallyWhenToolCallCompleted?: boolean;
};

export function useNewQuizIdeaChat({
  path,
  initialMessages,
  sendAutomaticallyWhenToolCallCompleted = false,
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
        path,
        getAccessToken,
      }),
    [base, path, getAccessToken]
  );

  const sendAutomaticallyWhen = sendAutomaticallyWhenToolCallCompleted
    ? lastAssistantMessageIsCompleteWithToolCalls
    : undefined;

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
