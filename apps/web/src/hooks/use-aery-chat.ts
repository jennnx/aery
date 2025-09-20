import { useMemo } from 'react';
import {
  useChat,
  type UseChatOptions,
  type UseChatHelpers,
} from '@ai-sdk/react';
import { DefaultChatTransport, type UIMessage } from 'ai';
import { useAuth } from '@workos-inc/authkit-react';

type AeryChatOptions = Omit<UseChatOptions<UIMessage>, 'transport'> & {
  /** Endpoint path, e.g. "/api/chat" or "api/chat" */
  path: string;
};

/**
 * Reusable chat hook with:
 * - WorkOS access token auto-injection (Bearer)
 * - Base URL from Vite env: VITE_CONVEX_URL=https://healthy-finch-686.convex.cloud
 * - Example usage: useAeryChat({ path: '/api/chat' })
 * - Endpoint path supplied by the callsite
 */
export function useAeryChat({
  path,
  ...opts
}: AeryChatOptions): UseChatHelpers<UIMessage> & { ready: boolean } {
  const { getAccessToken, isLoading: authLoading } = useAuth();

  // Normalize base + path into an absolute URL
  const base = import.meta.env?.VITE_CONVEX_REQUEST_URL as string | undefined;
  if (!base) {
    // Fail fast with a helpful error during dev if the env var isn't set
    throw new Error(
      'VITE_CONVEX_REQUEST_URL is missing. Set it to your Convex URL'
    );
  }

  const api = useMemo(() => {
    const cleanBase = base.replace(/\/+$/, '');
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${cleanBase}${cleanPath}`;
  }, [base, path]);

  // Transport that fetches a fresh token right before each request
  const transport = useMemo(() => {
    return new DefaultChatTransport({
      api,
      credentials: 'include',
      headers: async () => {
        const token = await getAccessToken();
        if (!token) throw new Error('Not authenticated');
        return {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        };
      },
    });
  }, [api, getAccessToken]);

  const chat = useChat({
    ...opts,
    transport,
  });

  // Block UI interactions until auth + chat are both ready
  const ready = !authLoading && chat.status === 'ready';

  return {
    ...chat,
    ready,
  };
}
