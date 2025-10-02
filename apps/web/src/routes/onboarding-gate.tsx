import { Outlet, useLocation, Navigate } from 'react-router';
import { useAuthState } from '@/hooks/use-auth-state';

export default function OnboardingGate() {
  const { isOnboarded } = useAuthState();
  const location = useLocation();

  // If user is not onboarded, redirect to onboarding
  // (unless they're already on an onboarding route)
  if (!isOnboarded) {
    // Prevent redirect loop
    if (
      location.pathname === '/onboarding' ||
      location.pathname === '/onboarding/loading'
    ) {
      return <Outlet />;
    }
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}
