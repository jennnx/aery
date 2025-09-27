import { Outlet } from 'react-router';
import Spinner from '@/pages/spinner';
// import Onboarding from '@/pages/onboarding';
import { useAuthState } from '@/hooks/use-auth-state';

export default function AuthGate() {
  // const { isLoading, isOnboarded } = useAuthState();
  const { isLoading } = useAuthState();

  if (isLoading) {
    return <Spinner />;
  }

  // if (!isOnboarded) {
  //   return <Onboarding />;
  // }

  return <Outlet />;
}
