import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@workspace/backend/_generated/api";
import type { Id } from "@workspace/backend/_generated/dataModel";
import { useAuth } from "@workos-inc/authkit-react";

type WorkOSUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  profilePictureUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

/**
 * Retrieves the auth state from WorkOS, syncs with our convex db, and returns the auth state.
 *
 * @returns {isLoading, isAuthenticated, user, activeBusinessProfileId, isOnboarded}
 */
export function useAuthState(): {
  isLoading: boolean;
  isAuthenticated: boolean;
  user: WorkOSUser | null;
  activeBusinessProfileId: Id<"businessProfiles"> | null;
  isOnboarded: boolean;
} {
  const { isLoading, user } = useAuth();

  const isAuthenticated = !!user;

  // If userId is set, we know we are synced with the server and the convex user exists in our db.
  const [userId, setUserId] = useState<Id<"users"> | null>(null);
  const [activeBusinessProfileId, setActiveBusinessProfileId] =
    useState<Id<"businessProfiles"> | null>(null);
  const [isOnboarded, setIsOnboarded] = useState(false);

  // Must define outside of useEffect due to rules of hooks
  const syncUserMutation = useMutation(api.users.mutations.syncUser);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    async function syncUser() {
      const { id, activeBusinessProfileId, isOnboarded } =
        await syncUserMutation();

      setUserId(id);
      setActiveBusinessProfileId(activeBusinessProfileId);
      setIsOnboarded(isOnboarded);
    }

    syncUser();
    return () => setUserId(null);

    // Make sure the effect reruns if the user logs in with
    // a different identity
  }, [isAuthenticated, user?.id, syncUserMutation]);

  return {
    // isLoading = workos loading || we are saving to db atm
    isLoading: isLoading || (isAuthenticated && userId === null),
    isAuthenticated: isAuthenticated && userId !== null,
    user,
    activeBusinessProfileId,
    isOnboarded,
  };
}
