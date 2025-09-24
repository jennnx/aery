import { useMemo, useCallback } from 'react';
import {
  useChat,
  type UseChatOptions,
  type UseChatHelpers,
} from '@ai-sdk/react';
import { useAuth } from '@workos-inc/authkit-react';

import { createAuthedChatTransport } from '../utils/chat-transport';
import { buildChoiceIndex, formatChoiceReply } from '../utils/chat-choice';
import { includeAssistantContext } from '../utils/chat-context';
import {
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIMessage,
} from 'ai';
import type { CreateQuizFlowToolSet } from '@aery/backend/types';

type ChoiceOption = {
  id: string; // stable machine id (not globally unique)
  label: string; // what the user sees and what we send back
  letter: string; // required (A, B, C, ...)
};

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
  /** find the choices for a given assistant message */
  getChoiceState: (messageId: string) =>
    | {
        options: ReadonlyArray<ChoiceOption>;
        selectedOptionId?: string;
        allowCustomInput?: boolean;
      }
    | undefined;
  /** click handler: send the chosen label as the user's message */
  answerChoice: (args: {
    messageId: string;
    optionId: string;
  }) => Promise<void>;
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

  const choiceIndex = useMemo(
    () => buildChoiceIndex(chat.messages),
    [chat.messages]
  );

  const getChoiceState = useCallback(
    (messageId: string) => choiceIndex.get(messageId),
    [choiceIndex]
  );

  type ChatSendMessageArgs = Parameters<typeof chat.sendMessage>[0];

  const sendMessage = useCallback(
    async (args?: ChatSendMessageArgs) => {
      if (!args) {
        await chat.sendMessage(args);
        return;
      }

      if ('text' in args && typeof args.text === 'string') {
        const { userText } = includeAssistantContext({
          messages: chat.messages,
          userText: args.text,
        });
        await chat.sendMessage({
          ...args,
          text: userText,
        });
        return;
      }

      await chat.sendMessage(args);
    },
    [chat]
  );

  const answerChoice = useCallback(
    async ({
      messageId,
      optionId,
    }: {
      messageId: string;
      optionId: string;
    }) => {
      const entry = choiceIndex.get(messageId);
      if (!entry) return;
      const opt = entry.options.find(o => o.id === optionId);
      if (!opt) return;
      if (entry.selectedOptionId === optionId) return;
      const latestMessage = chat.messages.at(-1);
      if (!latestMessage || latestMessage.id !== messageId) {
        return;
      }
      // Highlight the selected option immediately in the local chat history
      chat.setMessages(prev =>
        prev.map(message => {
          if (message.id !== messageId) return message;
          if (message.role !== 'assistant') return message;
          const parts = message.parts ?? [];
          const updated = parts.map(p => {
            if (p.type === 'data-ui.choices') {
              return { ...p, data: { ...p.data, selectedOptionId: optionId } };
            }
            return p;
          });
          return { ...message, parts: updated };
        })
      );
      const text = formatChoiceReply(opt);
      await sendMessage({ text });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [choiceIndex, sendMessage]
  );

  return {
    ...chat,
    sendMessage,
    ready,
    getChoiceState,
    answerChoice,
  };
}
