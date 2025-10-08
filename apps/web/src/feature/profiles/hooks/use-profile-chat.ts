import { createAuthedChatTransport } from '@aery/ai';
import type { ProfileFlowToolSet } from '@aery/backend/types';
import {
  type UseChatHelpers,
  type UseChatOptions,
  useChat,
} from '@ai-sdk/react';
import { useAuth } from '@workos-inc/authkit-react';
import type { UIMessage } from 'ai';
import { lastAssistantMessageIsCompleteWithToolCalls } from 'ai';
import { useCallback, useMemo } from 'react';

type ProfileMessageMeta = {
  hidden?: boolean;
};

export type ProfileChatMessage = UIMessage<
  ProfileMessageMeta,
  never,
  ProfileFlowToolSet
>;

type ProfileChatOptions = Omit<
  UseChatOptions<ProfileChatMessage>,
  'transport'
> & {
  initialMessages?: ProfileChatMessage[];
};

export function useProfileChat({
  initialMessages,
  ...opts
}: ProfileChatOptions): UseChatHelpers<ProfileChatMessage> & {
  ready: boolean;
  onStart: () => void;
} {
  const { getAccessToken, isLoading: authLoading } = useAuth();

  const base = import.meta.env?.VITE_CONVEX_REQUEST_URL as string | undefined;
  if (!base) throw new Error('VITE_CONVEX_REQUEST_URL is missing. Set it.');

  const transport = useMemo(
    () =>
      createAuthedChatTransport({
        baseUrl: base,
        path: '/profile/chat',
        getAccessToken,
      }),
    [base, getAccessToken]
  );

  const chat = useChat<ProfileChatMessage>({
    ...opts,
    transport,
    messages: initialMessages ?? [],
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
  });

  const ready = !authLoading && chat.status === 'ready';

  const onStart = useCallback(() => {
    chat.sendMessage({
      text: "Let's get started.",
      metadata: { hidden: true },
    });
  }, [chat]);

  return { ...chat, ready, onStart };
}
