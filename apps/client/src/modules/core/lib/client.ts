import type { AppType } from "@summon-aery/zen-server";

import { hc } from 'hono/client';
import { env } from '@/env';

/**
 * A custom fetch implementation that intercepts all API requests.
 * If a 401 Unauthorized response is received, it assumes the user's
 * session is invalid. It then clears the authentication state and
 * triggers a redirect to the login page. This provides a centralized
 * way to handle session expiry.
 */
const customFetch: typeof fetch = async (input, init) => {
  const response = await fetch(input, init);

  if (response.status === 401) {
    // using dynamic import to avoid circular dependency
    // client -> useAuth -> client
    const { useAuth } = await import('@auth/stores/auth.store');
    const authStore = useAuth();
    authStore.clearAuth();
    authStore.redirectToLogin();
  }

  return response;
}

export const client = hc<AppType>(env.VITE_API_URL, {
  init: {
    credentials: 'include',
  },
  fetch: customFetch,
});