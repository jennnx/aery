import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuthState } from '@/hooks/use-auth-state';

export default function OnboardingAndPricingGate() {
  const { isOnboarded, planTier } = useAuthState();
  const location = useLocation();

  // Check for test mode parameter
  const searchParams = new URLSearchParams(location.search);
  const isTestMode = searchParams.get('testMode') === 'true';

  // If no plan yet, allow /pricing and /success; otherwise send to pricing
  if (!planTier) {
    if (
      location.pathname === '/pricing' ||
      location.pathname === '/success' ||
      location.pathname === '/callback'
    ) {
      return <Outlet />;
    }
    return <Navigate to="/pricing" replace={true} />;
  }

  // If user is not onboarded, redirect to onboarding
  // (unless they're already on an onboarding route)
  if (!isOnboarded) {
    // Prevent redirect loop
    if (location.pathname === '/onboarding' || location.pathname === '/onboarding/loading') {
      return <Outlet />;
    }
    return <Navigate to="/onboarding" replace={true} />;
  }

  // Allow already-onboarded users to access onboarding in test mode
  if (isOnboarded && isTestMode) {
    if (location.pathname === '/onboarding' || location.pathname === '/onboarding/loading') {
      return <Outlet />;
    }
  }

  return <Outlet />;
}
