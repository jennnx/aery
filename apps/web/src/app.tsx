import '@radix-ui/themes/styles.css';
import '@workos-inc/widgets/styles.css';
import './index.css';
import Spinner from './pages/spinner';
import { useAuthState } from './hooks/use-auth-state';
import { useAuth } from '@workos-inc/authkit-react';
import { useEffect } from 'react';
import { Toaster } from '@aery/ui/components/sonner';
import { TooltipProvider } from '@aery/ui/components/tooltip';
import { Outlet } from 'react-router';

function App() {
  const { isLoading, isAuthenticated } = useAuthState();
  const { signIn, isLoading: workosLoading, user: workosUser } = useAuth();

  // Only trigger WorkOS sign-in if WorkOS itself reports unauthenticated
  useEffect(() => {
    if (!workosLoading && !workosUser) {
      signIn();
    }
  }, [workosLoading, workosUser, signIn]);

  // Non-authenticated routes (loading/intermediary states)
  if (isLoading || !isAuthenticated) {
    return <Spinner />;
  }

  // Authenticated routes
  return (
    <TooltipProvider>
      <Toaster richColors position="top-center" />
      <Outlet />
    </TooltipProvider>
  );
}

export default App;
