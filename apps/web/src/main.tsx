import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthKitProvider, useAuth } from '@workos-inc/authkit-react';
import { ConvexProviderWithAuthKit } from '@convex-dev/workos';
import { ConvexReactClient } from 'convex/react';
import { RouterProvider } from 'react-router';
import router from '@/routes/router';
import {
  parsePlanSelectionFromState,
  storePendingPlanSelection,
} from '@/lib/onboarding-plan-selection';

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthKitProvider
      clientId={import.meta.env.VITE_WORKOS_CLIENT_ID}
      redirectUri={import.meta.env.VITE_WORKOS_REDIRECT_URI}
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
  </StrictMode>
);
