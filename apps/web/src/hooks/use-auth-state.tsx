import { api } from '@aery/backend/_generated/api';
import type { Doc, Id } from '@aery/backend/_generated/dataModel';
import type { PlanTier, SubscriptionStatus } from '@aery/backend/types';
import { useAuth } from '@workos-inc/authkit-react';
import { useMutation, useQuery } from 'convex/react';
import { usePostHog } from 'posthog-js/react';
import { useEffect, useRef, useState } from 'react';

type WorkOsUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  profilePictureUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

// Guard against duplicate in-flight sync attempts across multiple hook instances
const inFlightSyncByWorkosId: Set<string> = new Set();
// Minimal retry backoff: record last attempt time to avoid hot loops across rerenders
const lastAttemptByWorkosId: Map<string, number> = new Map();
const REATTEMPT_DELAY_MS = 3000;

/**
 * Reactive auth state sourced from Convex via the `authState` query.
 * If WorkOS auth is present but no Convex user exists yet, we trigger a one-time
 * creation via `syncUser` (misnamed; effectively `maybeCreateUser`).
 *
 * Identifier primer:
 * - `user.id` (WorkOS subject) is the canonical `userId` persisted across backend tables.
 * - `convexUserId` should only be used for operations that patch the Convex `users` table itself.
 */
export function useAuthState(): {
  isLoading: boolean;
  isAuthenticated: boolean;
  user: WorkOsUser | null;
  convexUserId: Id<'users'> | null;
  activeBusinessProfileId: Id<'businessProfiles'> | null;
  activeBusinessProfile: Doc<'businessProfiles'> | null;
  isOnboarded: boolean;
  planTier: PlanTier | null;
  subscriptionStatus: SubscriptionStatus | null;
} {
  const { isLoading: workosLoading, user } = useAuth();
  const posthog = usePostHog();

  const authState = useQuery(api.users.queries.authState);
  const syncUser = useMutation(api.users.mutations.syncUser);
  const ensureActiveBusinessProfile = useMutation(api.users.mutations.ensureActiveBusinessProfile);

  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    // Only attempt creation if:
    // - WorkOS is done loading and has a user
    // - Convex query finished (authState !== undefined)
    // - Convex has no user yet (authState === null)
    if (workosLoading) return;
    if (!user) return;
    if (authState === undefined) return;
    if (authState !== null) return;

    const workosId = user.id;
    if (!workosId) return;

    // Throttle repeated attempts for the same WorkOS id
    const lastAttempt = lastAttemptByWorkosId.get(workosId) ?? 0;
    const now = Date.now();
    if (now - lastAttempt < REATTEMPT_DELAY_MS) return;
    lastAttemptByWorkosId.set(workosId, now);

    // Avoid duplicate in-flight attempts across hook instances and rerenders
    if (inFlightSyncByWorkosId.has(workosId)) return;
    inFlightSyncByWorkosId.add(workosId);
    setIsSyncing(true);
    void syncUser()
      .catch((err: unknown) => {
        console.error('syncUser failed', err);
      })
      .finally(() => {
        // Always clear in-flight flag to allow future retries and prevent memory growth
        inFlightSyncByWorkosId.delete(workosId);
        setIsSyncing(false);
      });
  }, [workosLoading, user, authState, syncUser]);

  const convexUserId: Id<'users'> | null = authState?.convexUserId ?? null;
  const activeBusinessProfileId: Id<'businessProfiles'> | null =
    authState?.activeBusinessProfileId ?? null;
  const activeBusinessProfile: Doc<'businessProfiles'> | null =
    authState?.activeBusinessProfile ?? null;
  const isOnboarded: boolean = authState?.isOnboarded ?? false;
  const planTier: PlanTier | null = authState?.planTier ?? null;
  const subscriptionStatus: SubscriptionStatus | null = authState?.subscriptionStatus ?? null;

  const isAuthenticated = Boolean(user) && authState !== undefined && authState !== null;
  const isLoading =
    workosLoading ||
    authState === undefined ||
    (Boolean(user) && (authState === null || isSyncing));

  const ensureInFlight = useRef(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (authState === undefined || authState === null) return;
    const needsProfile = !(authState.activeBusinessProfileId && authState.activeBusinessProfile);
    if (!needsProfile) return;
    if (ensureInFlight.current) return;
    ensureInFlight.current = true;
    void ensureActiveBusinessProfile()
      .catch(err => {
        console.error('ensureActiveBusinessProfile failed', err);
      })
      .finally(() => {
        ensureInFlight.current = false;
      });
  }, [authState, ensureActiveBusinessProfile, isAuthenticated]);

  // PostHog identify: sync user to PostHog analytics when authenticated
  useEffect(() => {
    if (!posthog) return;

    if (isAuthenticated && user) {
      const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || undefined;
      posthog.identify(user.id, {
        email: user.email,
        name,
        firstName: user.firstName ?? undefined,
        lastName: user.lastName ?? undefined,
        profilePictureUrl: user.profilePictureUrl ?? undefined,
      });
    } else if (!isAuthenticated && !user) {
      // Reset when user logs out
      posthog.reset();
    }
  }, [posthog, isAuthenticated, user]);

  return {
    isLoading,
    isAuthenticated,
    user,
    convexUserId,
    activeBusinessProfileId,
    activeBusinessProfile,
    isOnboarded,
    planTier,
    subscriptionStatus,
  };
}
