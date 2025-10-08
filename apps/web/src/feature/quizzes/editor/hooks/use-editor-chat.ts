import { createAuthedChatTransport } from '@aery/ai';
import type { EditorUIMessage } from '@aery/backend/types';
import {
  type UseChatHelpers,
  type UseChatOptions,
  useChat,
} from '@ai-sdk/react';
import { useAuth } from '@workos-inc/authkit-react';
import { useMemo } from 'react';

type EditorChatOptions = Partial<UseChatOptions<EditorUIMessage>> & {
  initialMessages?: EditorUIMessage[];
  id?: string | null;
};

export function useEditorChat({
  initialMessages,
  id,
  ...opts
}: EditorChatOptions): UseChatHelpers<EditorUIMessage> & {
  ready: boolean;
} {
  const { getAccessToken, isLoading: authLoading } = useAuth();

  const base = import.meta.env?.VITE_CONVEX_REQUEST_URL as string | undefined;
  if (!base) throw new Error('VITE_CONVEX_REQUEST_URL is missing. Set it.');

  const transport = useMemo(
    () =>
      createAuthedChatTransport({
        baseUrl: base,
        path: '/editor/chat',
        getAccessToken,
      }),
    [base, getAccessToken]
  );

  const chat = useChat<EditorUIMessage>({
    ...opts,
    transport,
    // When id changes, the AI SDK chat store will re-key and reset state
    id: id ?? undefined,
    messages: initialMessages ?? [],
  });

  const ready = !authLoading && chat.status === 'ready';

  return {
    ...chat,
    ready,
  };
}
