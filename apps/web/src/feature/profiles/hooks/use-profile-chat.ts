import { useMemo } from 'react';
import { useAuth } from '@workos-inc/authkit-react';
import {
  useChat,
  type UseChatHelpers,
  type UseChatOptions,
} from '@ai-sdk/react';
import { createAuthedChatTransport } from '@aery/ai';
import type { UIMessage } from 'ai';
import { lastAssistantMessageIsCompleteWithToolCalls } from 'ai';
import type { ProfileFlowToolSet } from '@aery/backend/types';

export type ProfileChatMessage = UIMessage<never, never, ProfileFlowToolSet>;

type ProfileChatOptions = Omit<
  UseChatOptions<ProfileChatMessage>,
  'transport'
> & {
  initialMessages: ProfileChatMessage[];
};

export function useProfileChat({
  initialMessages,
  ...opts
}: ProfileChatOptions): UseChatHelpers<ProfileChatMessage> & {
  ready: boolean;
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

  return { ...chat, ready };
}
