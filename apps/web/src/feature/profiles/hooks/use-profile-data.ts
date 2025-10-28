import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { useMutation, useQuery } from 'convex/react';
import { useCallback, useState } from 'react';
import { toast } from '@aery/ui/components/sonner';
import { useAuthState } from '@/hooks/use-auth-state';

export function useProfileData(profileId: Id<'businessProfiles'> | undefined) {
  const profile = useQuery(
    api.businessProfiles.queries.getBusinessProfileById,
    profileId ? { businessProfileId: profileId } : 'skip'
  );

  const { activeBusinessProfileId } = useAuthState();
  const setActiveBusinessProfile = useMutation(
    api.businessProfiles.mutations.setActiveBusinessProfile
  );

  const [isSwitching, setIsSwitching] = useState(false);

  const isLoading = profileId ? profile === undefined : false;
  const isActive = profile ? profile._id === activeBusinessProfileId : false;

  const handleSwitchProfile = useCallback(async () => {
    if (!profile) return;
    if (profile._id === activeBusinessProfileId) return;

    setIsSwitching(true);
    try {
      await setActiveBusinessProfile({ businessProfileId: profile._id });
      toast.success('Active profile updated', {
        description: `${profile.name} is now your working profile.`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Please try again in a moment.';
      toast.error('Unable to switch profiles', {
        description: message,
      });
    } finally {
      setIsSwitching(false);
    }
  }, [profile, activeBusinessProfileId, setActiveBusinessProfile]);

  return {
    profile,
    isLoading,
    isActive,
    isSwitching,
    handleSwitchProfile,
  };
}
