import { Outlet } from 'react-router';
import { useAuthState } from '@/hooks/use-auth-state';
import Spinner from '@/pages/spinner';

export default function AuthGate() {
  const { isLoading } = useAuthState();

  if (isLoading) {
    return <Spinner />;
  }

  return <Outlet />;
}
