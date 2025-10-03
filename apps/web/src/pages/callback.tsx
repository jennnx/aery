import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useAuthState } from '@/hooks/use-auth-state';

export default function CallbackPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { isLoading, isAuthenticated, isOnboarded } = useAuthState();

  useEffect(() => {
    if (isLoading) return;
    // After WorkOS redirects back, our auth hook will create the user if needed.
    // Then we can route: if onboarded, go to home; else go to onboarding.
    if (isAuthenticated) {
      if (isOnboarded) navigate('/', { replace: true });
      else navigate('/onboarding', { replace: true });
    }
  }, [isAuthenticated, isLoading, isOnboarded, navigate]);

  return (
    <div className="text-muted-foreground p-6 text-sm">Signing you in…</div>
  );
}

