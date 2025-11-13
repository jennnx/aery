import { api } from '@aery/backend/_generated/api';
import type { Doc, Id } from '@aery/backend/_generated/dataModel';
import { useAuth } from '@workos-inc/authkit-react';
import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import { usePostHog } from 'posthog-js/react';
import { useEffect, useRef, useState } from 'react';

export type AppAuthStatus =
  | 'loading'
  | 'unauthenticated'
  | 'onboarding'
  | 'no-plan'
  | 'authenticated-and-ready';

export type AppAuthState = {
  status: AppAuthStatus;
  workosUser: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
  } | null;
  convexAuthenticated: boolean;
  convexUserId: Id<'users'> | null;
  activeBusinessProfileId: Id<'businessProfiles'> | null;
  activeBusinessProfile: Doc<'businessProfiles'> | null;
  planTier: string | null;
  subscriptionStatus: string | null;
  isOnboarded: boolean;
};
export function useAppAuth(): AppAuthState {
  const { isLoading: convexLoading, isAuthenticated: convexAuthenticated } = useConvexAuth();
  const { user: workosUser, isLoading: workosLoading } = useAuth();
  const posthog = usePostHog();

  const authState = useQuery(api.users.queries.authState);
  // NOTE: Use legacy syncUser to avoid typegen dependence during migration.
  const syncUser = useMutation(api.users.mutations.syncUser);

  const [isBootstrapping, setIsBootstrapping] = useState(false);
  const didBootstrapForUserIdRef = useRef<string | null>(null);

  // Small helpers to keep returns readable
  const mapWorkosUser = () =>
    workosUser
      ? {
          id: workosUser.id,
          email: workosUser.email,
          firstName: workosUser.firstName,
          lastName: workosUser.lastName,
        }
      : null;

  const makeState = (
    status: AppAuthStatus,
    overrides: Partial<AppAuthState> = {}
  ): AppAuthState => ({
    status,
    workosUser: mapWorkosUser(),
    convexAuthenticated,
    convexUserId: null,
    activeBusinessProfileId: null,
    activeBusinessProfile: null,
    planTier: null,
    subscriptionStatus: null,
    isOnboarded: false,
    ...overrides,
  });

  useEffect(() => {
    if (!convexAuthenticated) return;
    if (authState === undefined) return; // still loading query
    if (authState !== null) return; // already provisioned
    const currentUserId = workosUser?.id ?? null;
    if (!currentUserId) return;
    if (didBootstrapForUserIdRef.current === currentUserId) return;
    if (isBootstrapping) return;
    setIsBootstrapping(true);
    void syncUser()
      .then(() => {
        didBootstrapForUserIdRef.current = currentUserId;
      })
      .catch(() => {
        // best-effort; status machine will keep us in loading until next tick
      })
      .finally(() => setIsBootstrapping(false));
  }, [convexAuthenticated, authState, syncUser, workosUser, isBootstrapping]);

  // Reset per-user bootstrap marker on sign-out
  useEffect(() => {
    if (!workosUser) {
      didBootstrapForUserIdRef.current = null;
    }
  }, [workosUser]);

  // PostHog identify on Ready; reset otherwise
  useEffect(() => {
    if (!posthog) return;
    if (convexAuthenticated && authState) {
      const name = workosUser
        ? [workosUser.firstName, workosUser.lastName].filter(Boolean).join(' ') || undefined
        : undefined;
      if (workosUser) {
        posthog.identify(workosUser.id, {
          email: workosUser.email,
          name,
          firstName: workosUser.firstName ?? undefined,
          lastName: workosUser.lastName ?? undefined,
        });
      }
    } else if (!convexAuthenticated && !workosUser) {
      posthog.reset();
    }
  }, [posthog, convexAuthenticated, authState, workosUser]);

  // Compute status
  if (convexLoading || workosLoading) {
    return makeState('loading', { convexAuthenticated: false });
  }

  if (!convexAuthenticated) {
    return makeState('unauthenticated', { convexAuthenticated: false });
  }

  if (authState === undefined || authState === null || isBootstrapping) {
    return makeState('loading', { convexAuthenticated: true });
  }

  const status: AppAuthStatus = !authState.planTier
    ? 'no-plan'
    : authState.isOnboarded
      ? 'authenticated-and-ready'
      : 'onboarding';

  return makeState(status, {
    convexAuthenticated: true,
    convexUserId: authState.convexUserId,
    activeBusinessProfileId: authState.activeBusinessProfileId,
    activeBusinessProfile: authState.activeBusinessProfile,
    planTier: authState.planTier,
    subscriptionStatus: authState.subscriptionStatus,
    isOnboarded: authState.isOnboarded,
  });
}
