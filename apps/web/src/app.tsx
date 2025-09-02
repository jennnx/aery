import Spinner from './pages/spinner';
import AuthenticatedRoutes from './routes/authenticated-routes';
import { useAuthState } from './hooks/use-auth-state';
import './index.css';
import { useAuth } from '@workos-inc/authkit-react';
import { useEffect } from 'react';
import { Toaster } from '@aery/ui/components/sonner';
import { TooltipProvider } from '@aery/ui/components/tooltip';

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
      <AuthenticatedRoutes />
    </TooltipProvider>
  );
}

export default App;
