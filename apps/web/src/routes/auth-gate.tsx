import { Outlet } from 'react-router';
import Spinner from '@/pages/spinner';
import { useAuthState } from '@/hooks/use-auth-state';

export default function AuthGate() {
  const { isLoading } = useAuthState();

  if (isLoading) {
    return <Spinner />;
  }

  return <Outlet />;
}
