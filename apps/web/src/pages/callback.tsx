import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { useAuthState } from '@/hooks/use-auth-state';
import { useAction } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import {
  clearPendingPlanSelection,
  peekPendingPlanSelection,
} from '@/lib/onboarding-plan-selection';

export default function CallbackPage() {
  const navigate = useNavigate();
  const { isLoading, isAuthenticated, isOnboarded, planTier } = useAuthState();
  const createCheckoutSession = useAction(
    api.billing.actions.createCheckoutSession
  );
  const hasHandledRedirect = useRef(false);

  useEffect(() => {
    if (isLoading || !isAuthenticated) return;
    if (hasHandledRedirect.current) return;

    const pendingPlan = peekPendingPlanSelection();

    if (pendingPlan && !planTier) {
      hasHandledRedirect.current = true;
      void (async () => {
        try {
          const session = await createCheckoutSession({
            plan: pendingPlan.plan,
            interval: pendingPlan.interval,
          });
          clearPendingPlanSelection();
          window.location.assign(session.url);
        } catch (error) {
          console.error(
            'Failed to create checkout session from callback',
            error
          );
          clearPendingPlanSelection();
          navigate('/pricing', { replace: true });
        }
      })();
      return;
    }

    clearPendingPlanSelection();
    hasHandledRedirect.current = true;

    if (isOnboarded) {
      navigate('/', { replace: true });
    } else {
      navigate('/onboarding', { replace: true });
    }
  }, [
    createCheckoutSession,
    isAuthenticated,
    isLoading,
    isOnboarded,
    navigate,
    planTier,
  ]);

  return (
    <div className="text-muted-foreground p-6 text-sm">Signing you in…</div>
  );
}
