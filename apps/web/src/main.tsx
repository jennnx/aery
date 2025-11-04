import { ConvexProviderWithAuthKit } from '@convex-dev/workos';
import { AuthKitProvider, useAuth } from '@workos-inc/authkit-react';
import { ConvexReactClient } from 'convex/react';
import { PostHogProvider } from 'posthog-js/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import {
  parsePlanSelectionFromState,
  storePendingPlanSelection,
} from '@/lib/onboarding-plan-selection';
import router from '@/routes/router';

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL);

// biome-ignore lint/style/noNonNullAssertion: React app launch
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PostHogProvider
      apiKey={import.meta.env.VITE_PUBLIC_POSTHOG_KEY}
      options={{
        api_host: import.meta.env.VITE_PUBLIC_POSTHOG_HOST,
        defaults: '2025-05-24',
        capture_exceptions: true,
        debug: import.meta.env.MODE === 'development',
      }}
    >
      <AuthKitProvider
        clientId={import.meta.env.VITE_WORKOS_CLIENT_ID}
        redirectUri={import.meta.env.VITE_WORKOS_REDIRECT_URI}
        devMode={true}
        onRefreshFailure={({ signIn }) => {
          // If refresh fails, initiate a new sign-in to recover quietly
          void signIn();
        }}
        onRedirectCallback={({ state }) => {
          const selection = parsePlanSelectionFromState(state);
          if (selection) {
            storePendingPlanSelection(selection);
          }
        }}
      >
        <ConvexProviderWithAuthKit client={convex} useAuth={useAuth}>
          <RouterProvider router={router} />
        </ConvexProviderWithAuthKit>
      </AuthKitProvider>
    </PostHogProvider>
  </StrictMode>
);
