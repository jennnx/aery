import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery } from 'convex/react';
import type { Doc, Id } from '@aery/backend/_generated/dataModel';
import { api } from '@aery/backend/_generated/api';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@aery/ui/components/avatar';
import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import { Card } from '@aery/ui/components/card';
import { DropdownMenu } from '@aery/ui/components/dropdown-menu';
import { Skeleton } from '@aery/ui/components/skeleton';
import { toast } from '@aery/ui/components/sonner';
import { cn } from '@aery/ui/lib/utils';
import {
  Globe,
  Loader2,
  MoreHorizontal,
  Star,
  ArrowUpRight,
} from 'lucide-react';
import { useAuthState } from '@/hooks/use-auth-state';
import { formatWebsite } from '@/feature/profiles/utils/format-website';

export function ProfilesList() {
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
      if (profile._id === activeBusinessProfileId) {
        return;
      }

      setPendingProfileId(profile._id);
      try {
        await setActiveBusinessProfile({
          businessProfileId: profile._id,
        });
        toast.success('Active profile updated', {
          description: `${profile.name} is now your working profile.`,
        });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Please try again in a moment.';
        toast.error('Unable to switch profiles', {
          description: message,
        });
      } finally {
        setPendingProfileId(null);
      }
    },
    [activeBusinessProfileId, setActiveBusinessProfile]
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, idx) => (
          <Card
            key={idx}
            className="bg-background/60 border-border/60 border p-6 shadow-sm"
          >
            <div className="flex items-center gap-4">
              <Skeleton className="h-12 w-12 rounded-full" />
              <div className="flex-1 space-y-3">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  }

  if (visibleProfiles.length === 0) {
    return (
      <Card className="bg-background/60 border-border/60 border border-dashed p-10 text-center shadow-sm">
        <div className="space-y-2">
          <p className="text-base font-medium">
            You haven’t added any profiles yet.
          </p>
          <p className="text-muted-foreground text-sm">
            Create a business profile to start drafting quizzes tailored to your
            brand.
          </p>
          <div>
            <Button asChild className="mt-3">
              <Link to="/profiles/new">Create your first profile</Link>
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {visibleProfiles.map(profile => {
        const isActive = profile._id === activeBusinessProfileId;
        const isPending = pendingProfileId === profile._id;
        const websiteDisplay = formatWebsite(profile.websiteUrl);
        const initials = getInitials(profile.name);

        return (
          <Card
            key={profile._id}
            className={cn(
              'bg-background/60 border-border/60 border p-6 shadow-sm transition-all',
              'hover:border-border hover:shadow-md'
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-6">
              <div className="flex min-w-0 items-center gap-4">
                <Avatar className="border-border/40 h-12 w-12 border">
                  {profile.logoUrl ? (
                    <AvatarImage src={profile.logoUrl} alt={profile.name} />
                  ) : (
                    <AvatarFallback className="bg-muted text-base font-semibold">
                      {initials}
                    </AvatarFallback>
                  )}
                </Avatar>

                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-semibold tracking-tight">
                      {profile.name}
                    </span>
                    {isActive ? (
                      <Badge
                        variant="secondary"
                        className="flex items-center gap-1 rounded-full px-2 py-0.5 text-xs"
                      >
                        <Star className="size-3" fill="currentColor" />
                        Active
                      </Badge>
                    ) : null}
                  </div>

                  {websiteDisplay ? (
                    <a
                      href={websiteDisplay.href}
                      target="_blank"
                      rel="noreferrer"
                      className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
                    >
                      <Globe className="size-3.5" />
                      <span className="truncate">{websiteDisplay.label}</span>
                      <ArrowUpRight className="size-3.5" />
                    </a>
                  ) : (
                    <span className="text-muted-foreground text-sm">
                      Website pending setup
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!isActive ? (
                  <Button
                    variant="secondary"
                    onClick={() => handleSwitchProfile(profile)}
                    disabled={isPending}
                  >
                    {isPending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : null}
                    {isPending ? 'Switching…' : 'Set active'}
                  </Button>
                ) : null}

                <Button variant="outline" asChild>
                  <Link to={`/profiles/${profile._id}`}>View details</Link>
                </Button>

                <DropdownMenu.Root>
                  <DropdownMenu.Trigger
                    className="text-muted-foreground hover:text-foreground hover:border-border/60 hover:bg-accent/40 flex h-9 w-9 items-center justify-center rounded-full border border-transparent transition-colors"
                    aria-label={`Profile actions for ${profile.name}`}
                  >
                    <MoreHorizontal className="size-5" />
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Content align="end">
                    <DropdownMenu.Item
                      className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                      onSelect={() =>
                        toast.message('Deletion coming soon', {
                          description:
                            'We’re adding profile deletion shortly. For now, reach out to the team if you need one removed.',
                        })
                      }
                    >
                      Delete profile
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Root>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return (words[0]![0]! + words[1]![0]!).toUpperCase();
}
