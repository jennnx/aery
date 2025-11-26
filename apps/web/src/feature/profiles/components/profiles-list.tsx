import { api } from '@aery/backend/_generated/api';
import type { Doc, Id } from '@aery/backend/_generated/dataModel';
import { Avatar, AvatarFallback, AvatarImage } from '@aery/ui/components/avatar';
import { Button } from '@aery/ui/components/button';
import { Card } from '@aery/ui/components/card';
import { Skeleton } from '@aery/ui/components/skeleton';
import { toast } from '@aery/ui/components/sonner';
import { useMutation, useQuery } from 'convex/react';
import { Loader2, Star } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { getInitials } from '@/feature/profiles/utils/get-initials';
import { useAppAuth } from '@/hooks/use-app-auth';

export function ProfilesList() {
  const navigate = useNavigate();
  const { activeBusinessProfileId } = useAppAuth();
  const profiles = useQuery(api.businessProfiles.queries.getBusinessProfiles, {});
  const setActiveBusinessProfile = useMutation(
    api.businessProfiles.mutations.setActiveBusinessProfile
  );
  const [pendingProfileId, setPendingProfileId] = useState<Id<'businessProfiles'> | null>(null);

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
    async (e: React.MouseEvent, profile: Doc<'businessProfiles'>) => {
      e.preventDefault(); // Prevent navigation
      e.stopPropagation(); // Stop event bubbling

      if (profile._id === activeBusinessProfileId) return;
      setPendingProfileId(profile._id);
      try {
        await setActiveBusinessProfile({ businessProfileId: profile._id });
        toast.success('Active profile updated', {
          description: `${profile.name} is now your working profile.`,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Please try again in a moment.';
        toast.error('Unable to switch profiles', { description: message });
      } finally {
        setPendingProfileId(null);
      }
    },
    [activeBusinessProfileId, setActiveBusinessProfile]
  );

  if (isLoading) {
    return (
      <div className="grid gap-6 sm:grid-cols-2 lg:gap-8 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: Static skeleton list
          <Card key={i} className="border-border/40 bg-card/50 p-6">
            <div className="flex items-center gap-4 mb-6">
              <Skeleton className="h-12 w-12 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
            <Skeleton className="h-9 w-full" />
          </Card>
        ))}
      </div>
    );
  }

  if (visibleProfiles.length === 0) {
    return (
      <div className="border-border/40 bg-muted/10 flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed p-10 text-center">
        <div className="max-w-md space-y-4">
          <div className="bg-muted/20 mx-auto flex size-12 items-center justify-center rounded-full">
            <span className="text-2xl">🏢</span>
          </div>
          <div className="space-y-1">
            <p className="text-lg font-medium">No profiles yet</p>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Create a business profile to start generating leads and managing your brand.
            </p>
          </div>
          <div className="pt-2">
            <Button asChild={true}>
              <Link to="/profiles/new">Create Profile</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:gap-8 xl:grid-cols-3">
      {visibleProfiles.map(profile => {
        const isActive = profile._id === activeBusinessProfileId;
        const isPending = pendingProfileId === profile._id;
        const initials = getInitials(profile.name);

        return (
          <Card
            key={profile._id}
            onClick={() => navigate(`/profiles/${profile._id}`)}
            className={`group border-border/40 bg-card/50 hover:border-primary/20 hover:bg-card hover:shadow-sm relative flex flex-col justify-between overflow-hidden transition-all duration-300 cursor-pointer ${
              isActive ? 'ring-1 ring-primary/20 border-primary/20 bg-primary/5' : ''
            }`}
          >
            <Link
              to={`/profiles/${profile._id}`}
              className="focus-visible:ring-primary absolute inset-0 z-10 rounded-xl focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <span className="sr-only">View details for {profile.name}</span>
            </Link>

            <div className="flex flex-1 flex-col p-6 md:p-8">
              <div className="flex items-start justify-between gap-4 mb-6">
                <div className="flex items-center gap-4">
                  <Avatar className="h-12 w-12 border border-border/50 shadow-sm">
                    {profile.logoUrl ? (
                      <AvatarImage src={profile.logoUrl} alt={profile.name} />
                    ) : (
                      <AvatarFallback className="bg-muted text-sm font-semibold text-muted-foreground">
                        {initials}
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <div>
                    <h2 className="text-foreground text-lg font-semibold tracking-tight transition-colors">
                      {profile.name}
                    </h2>
                    <p className="text-muted-foreground text-sm">
                      {isActive ? 'Active Profile' : 'Inactive'}
                    </p>
                  </div>
                </div>

                {isActive && (
                  <div className="relative flex size-2.5 shrink-0 rounded-full bg-emerald-500">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  </div>
                )}
              </div>

              <div className="mt-auto pt-2 relative z-20">
                {isActive ? (
                  <Button
                    variant="outline"
                    className="w-full bg-background border-primary/20 text-primary hover:bg-background hover:text-primary cursor-default opacity-100 shadow-sm"
                    disabled
                  >
                    <Star className="mr-2 h-4 w-4 fill-current" />
                    Currently Active
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    className="w-full border-border/50 bg-background shadow-sm hover:border-primary/50 hover:bg-primary/5 hover:text-primary transition-all"
                    onClick={e => handleSwitchProfile(e, profile)}
                    disabled={isPending}
                  >
                    {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    {isPending ? 'Switching...' : 'Set as Active'}
                  </Button>
                )}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
