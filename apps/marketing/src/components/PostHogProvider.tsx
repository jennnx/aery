'use client';

import posthog from 'posthog-js';
import { PostHogProvider as PhProvider } from 'posthog-js/react';
import { useEffect } from 'react';
import { env } from '@/lib/env';

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    posthog.init(env.NEXT_PUBLIC_POSTHOG_KEY, {
      api_host: '/ingest',
      ui_host: 'https://us.posthog.com',
      defaults: '2025-05-24',
      capture_exceptions: true,
      debug: env.NODE_ENV === 'development',
    });
  }, []);

  return <PhProvider client={posthog}>{children}</PhProvider>;
}
