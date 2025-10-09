import '@radix-ui/themes/styles.css';
import '@workos-inc/widgets/styles.css';
import './index.css';
import { Toaster } from '@aery/ui/components/sonner.tsx';
import { TooltipProvider } from '@aery/ui/components/tooltip.tsx';
import { useAuth } from '@workos-inc/authkit-react';
import { useEffect } from 'react';
import { Outlet } from 'react-router';
import {
  parsePlanSelectionFromSearch,
  storePendingPlanSelection,
} from '@/lib/onboarding-plan-selection';
import { useAuthState } from './hooks/use-auth-state.tsx';
import Spinner from './pages/spinner.tsx';

function App() {
  const { isLoading, isAuthenticated } = useAuthState();
  const { signIn, isLoading: workosLoading, user: workosUser } = useAuth();

  // Only trigger WorkOS sign-in if WorkOS itself reports unauthenticated
  useEffect(() => {
    if (workosLoading || workosUser) return;

    const selection = parsePlanSelectionFromSearch(window.location.search);
    if (selection) {
      storePendingPlanSelection(selection);

      const url = new URL(window.location.href);
      url.searchParams.delete('plan');
      url.searchParams.delete('interval');
      window.history.replaceState({}, document.title, `${url.pathname}${url.search}${url.hash}`);

      signIn({
        state: {
          onboardingPlan: selection.plan,
          onboardingInterval: selection.interval,
        },
      });
      return;
    }

    signIn();
  }, [workosLoading, workosUser, signIn]);

  // Non-authenticated routes (loading/intermediary states)
  if (isLoading || !isAuthenticated) {
    return <Spinner />;
  }

  // Authenticated routes
  return (
    <TooltipProvider>
      <Toaster richColors={true} position="top-center" />
      <Outlet />
    </TooltipProvider>
  );
}

export default App;
