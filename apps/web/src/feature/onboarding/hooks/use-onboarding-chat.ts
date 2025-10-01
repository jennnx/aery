import { useChat } from '@ai-sdk/react';
import {
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIMessage,
} from 'ai';
import { useAuth } from '@workos-inc/authkit-react';
import { useMemo } from 'react';
import { createAuthedChatTransport } from '@aery/ai';

export type OnboardingChatMessage = UIMessage<
  { first?: boolean },
  never,
  never
>;

const INITIAL_MESSAGES: OnboardingChatMessage[] = [
  {
    id: 'initial-onboarding-message',
    role: 'assistant',
    parts: [
      {
        type: 'text',
        text: 'Welcome to Aery! First things first: What is your business URL?',
      },
    ],
    metadata: { first: true },
  },
];

export function useOnboardingChat() {
  const { getAccessToken, isLoading: authLoading } = useAuth();

  const base = import.meta.env?.VITE_CONVEX_REQUEST_URL as string | undefined;
  if (!base) throw new Error('VITE_CONVEX_REQUEST_URL is missing. Set it.');

  const transport = useMemo(
    () =>
      createAuthedChatTransport({
        baseUrl: base,
        path: '/onboarding/chat',
        getAccessToken,
      }),
    [base, getAccessToken]
  );

  const chat = useChat<OnboardingChatMessage>({
    transport,
    messages: INITIAL_MESSAGES,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
  });

  const ready = !authLoading && chat.status === 'ready';

  return { ...chat, ready };
}
