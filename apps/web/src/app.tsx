import '@radix-ui/themes/styles.css';
import '@workos-inc/widgets/styles.css';
import './index.css';
import { Toaster } from '@aery/ui/components/sonner';
import { TooltipProvider } from '@aery/ui/components/tooltip';
import { useAuth } from '@workos-inc/authkit-react';
import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { useAppAuth } from '@/hooks/use-app-auth';
import {
  parsePlanSelectionFromSearch,
  storePendingPlanSelection,
} from '@/lib/onboarding-plan-selection';
import OnboardingPage from '@/pages/onboarding';
import PricingPage from '@/pages/pricing';
import { NotificationsContainer } from './feature/jobs/components/notifications-container';
import OnboardingLoadingPage from './feature/onboarding/components/onboarding-loading-page';
import Spinner from './pages/spinner';

function App() {
  const { status } = useAppAuth();
  const { signIn, isLoading: workosLoading, user: workosUser } = useAuth();
  const location = useLocation();
  const isOnboardingLoadingRoute = location.pathname.startsWith('/onboarding/loading');
  const canShowOnboardingLoading = status === 'onboarding' || status === 'authenticated-and-ready';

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

  // Gate rendering by app auth status
  if (status === 'loading' || status === 'unauthenticated') {
    return <Spinner />;
  }

  if (isOnboardingLoadingRoute && canShowOnboardingLoading) {
    return <OnboardingLoadingPage />;
  }

  if (status === 'no-plan') {
    return <PricingPage />;
  }

  if (status === 'onboarding') {
    return <OnboardingPage />;
  }

  // authenticated-and-ready
  return (
    <TooltipProvider>
      <Toaster richColors={true} position="top-center" />
      <Toaster id="jobs" position="bottom-right" duration={Infinity} />
      <NotificationsContainer />
      <Outlet />
    </TooltipProvider>
  );
}

export default App;
