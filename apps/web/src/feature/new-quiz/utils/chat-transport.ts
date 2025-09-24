import { DefaultChatTransport } from 'ai';

type TokenGetter = () => Promise<string | null>;

export function createAuthedChatTransport(opts: {
  baseUrl: string; // e.g. import.meta.env.VITE_CONVEX_REQUEST_URL
  path: string; // e.g. "/ideate/chat"
  getAccessToken: TokenGetter;
}) {
  const cleanBase = opts.baseUrl.replace(/\/+$/, '');
  const cleanPath = opts.path.startsWith('/') ? opts.path : `/${opts.path}`;
  const api = `${cleanBase}${cleanPath}`;

  return new DefaultChatTransport({
    api,
    credentials: 'include',
    headers: async () => {
      const token = await opts.getAccessToken();
      if (!token) throw new Error('Not authenticated');
      return {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      };
    },
  });
}
