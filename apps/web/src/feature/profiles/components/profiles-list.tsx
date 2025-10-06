import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQuery } from 'convex/react';
import type { Doc, Id } from '@aery/backend/_generated/dataModel';
import { api } from '@aery/backend/_generated/api';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@aery/ui/components/avatar';
import { Button } from '@aery/ui/components/button';
import { Skeleton } from '@aery/ui/components/skeleton';
import { toast } from '@aery/ui/components/sonner';
import { Loader2, Star } from 'lucide-react';
import { useAuthState } from '@/hooks/use-auth-state';
import { getInitials } from '@/feature/profiles/utils/get-initials';

export function ProfilesList() {
  const navigate = useNavigate();
  const { activeBusinessProfileId } = useAuthState();
  const profiles = useQuery(
    api.businessProfiles.queries.getBusinessProfiles,
    {}
  );
  const setActiveBusinessProfile = useMutation(
    api.businessProfiles.mutations.setActiveBusinessProfile
  );
  const [pendingProfileId, setPendingProfileId] =
    useState<Id<'businessProfiles'> | null>(null);

  const isLoading = profiles === undefined;
  const visibleProfiles = useMemo(() => {
    if (!profiles) return [];
    const filtered = profiles.filter(profile => !profile.isDeleted);
    if (filtered.length <= 1) return filtered;
    return filtered.slice().sort((a, b) => {
      const aIsActive = a._id === activeBusinessProfileId;
      const bIsActive = b._id === activeBusinessProfileId;
      if (aIsActive && !bIsActive) return -1;
      if (!aIsActive && bIsActive) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [profiles, activeBusinessProfileId]);

  const handleSwitchProfile = useCallback(
    async (profile: Doc<'businessProfiles'>) => {
      if (profile._id === activeBusinessProfileId) return;
      setPendingProfileId(profile._id);
      try {
        await setActiveBusinessProfile({ businessProfileId: profile._id });
        toast.success('Active profile updated', {
          description: `${profile.name} is now your working profile.`,
        });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Please try again in a moment.';
        toast.error('Unable to switch profiles', { description: message });
      } finally {
        setPendingProfileId(null);
      }
    },
    [activeBusinessProfileId, setActiveBusinessProfile]
  );

  if (isLoading) {
    return (
      <div className="border-border/60 bg-card/50 overflow-hidden rounded-xl border">
        <div className="divide-y">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-4 px-6 py-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="min-w-0 space-y-2">
                  <Skeleton className="h-4 w-36" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-24" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (visibleProfiles.length === 0) {
    return (
      <div className="border-border/60 rounded-xl border border-dashed p-12 text-center">
        <p className="text-sm">No profiles yet</p>
        <div>
          <Button asChild size="sm" className="mt-4">
            <Link to="/profiles/new">Create profile</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="border-border/60 bg-card/50 overflow-hidden rounded-xl border">
      <ul className="divide-y">
        {visibleProfiles.map(profile => {
          const isActive = profile._id === activeBusinessProfileId;
          const isPending = pendingProfileId === profile._id;
          const initials = getInitials(profile.name);

          return (
            <li
              key={profile._id}
              className={`group hover:bg-muted/50 flex cursor-pointer items-center justify-between gap-4 px-6 py-5 transition-colors ${
                isActive ? 'bg-muted/40' : ''
              }`}
              onClick={() => navigate(`/profiles/${profile._id}`)}
              role="button"
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate(`/profiles/${profile._id}`);
                }
              }}
            >
              <div className="flex min-w-0 items-center gap-3">
                <Avatar className="h-10 w-10">
                  {profile.logoUrl ? (
                    <AvatarImage src={profile.logoUrl} alt={profile.name} />
                  ) : (
                    <AvatarFallback className="text-sm font-semibold">
                      {initials}
                    </AvatarFallback>
                  )}
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-base font-medium tracking-tight">
                    {profile.name}
                  </p>
                  {isActive ? (
                    <span className="text-primary/90 inline-flex items-center gap-1 text-xs font-medium">
                      <Star className="mb-1 h-3 w-3" />
                      Active
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!isActive ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={e => {
                      e.stopPropagation();
                      void handleSwitchProfile(profile);
                    }}
                    disabled={isPending}
                  >
                    {isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    {isPending ? 'Switching…' : 'Set active'}
                  </Button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
