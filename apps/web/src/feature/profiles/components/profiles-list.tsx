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
import { DropdownMenu } from '@aery/ui/components/dropdown-menu';
import { Skeleton } from '@aery/ui/components/skeleton';
import { toast } from '@aery/ui/components/sonner';
import { ArrowUpRight, Globe, Loader2, MoreHorizontal } from 'lucide-react';
import { useAuthState } from '@/hooks/use-auth-state';
import { formatWebsite } from '@/feature/profiles/utils/format-website';
import { getInitials } from '@/feature/profiles/utils/get-initials';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@aery/ui/components/table';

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
      <div className="border-border/60 bg-card/50 overflow-hidden rounded-2xl border shadow-sm">
        <div className="divide-y">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-6 px-6 py-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="min-w-0 space-y-2">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-28" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-20" />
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
      <div className="border-border/60 bg-muted/20 rounded-2xl border border-dashed p-12 text-center">
        <div className="space-y-2">
          <p className="text-base font-medium tracking-tight">
            No profiles yet
          </p>
          <p className="text-muted-foreground text-sm">
            Create a business profile to start drafting quizzes tailored to your
            brand.
          </p>
          <div>
            <Button asChild size="sm" className="mt-4">
              <Link to="/profiles/new">Create your first profile</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border-border/60 bg-card/60 overflow-hidden rounded-2xl border shadow-sm">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-muted-foreground w-2/5 pl-6 text-[11px] font-semibold tracking-[0.16em] uppercase">
              Profile
            </TableHead>
            <TableHead className="text-muted-foreground w-2/5 text-[11px] font-semibold tracking-[0.16em] uppercase">
              Website
            </TableHead>
            <TableHead className="text-muted-foreground w-1/5 pr-6 text-right text-[11px] font-semibold tracking-[0.16em] uppercase">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visibleProfiles.map(profile => {
            const isActive = profile._id === activeBusinessProfileId;
            const isPending = pendingProfileId === profile._id;
            const websiteDisplay = formatWebsite(profile.websiteUrl);
            const initials = getInitials(profile.name);

            return (
              <TableRow
                key={profile._id}
                className="group border-border/40 hover:bg-muted/40 transition-colors"
              >
                <TableCell className="pl-6">
                  <div className="flex min-w-0 items-center gap-4">
                    <Avatar className="border-border/60 bg-background h-10 w-10 border shadow-sm">
                      {profile.logoUrl ? (
                        <AvatarImage src={profile.logoUrl} alt={profile.name} />
                      ) : (
                        <AvatarFallback className="bg-muted text-xs font-semibold">
                          {initials}
                        </AvatarFallback>
                      )}
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium tracking-tight">
                          {profile.name}
                        </span>
                        {isActive ? (
                          <Badge
                            variant="outline"
                            className="border-primary/30 bg-primary/10 text-primary text-[10px] font-medium tracking-[0.2em] uppercase"
                          >
                            Active
                          </Badge>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {websiteDisplay ? (
                    <a
                      href={websiteDisplay.href}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-foreground inline-flex items-center gap-1 text-sm font-medium transition-colors"
                    >
                      <Globe className="text-muted-foreground size-3" />
                      <span className="truncate">{websiteDisplay.label}</span>
                      <ArrowUpRight className="size-3" />
                    </a>
                  ) : (
                    <span className="block text-sm">Website pending setup</span>
                  )}
                </TableCell>
                <TableCell className="pr-6">
                  <div className="flex items-center justify-end gap-2 text-xs font-medium opacity-80 transition-opacity group-hover:opacity-100">
                    {!isActive ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSwitchProfile(profile)}
                        disabled={isPending}
                      >
                        {isPending ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : null}
                        {isPending ? 'Switching…' : 'Set active'}
                      </Button>
                    ) : null}

                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/profiles/${profile._id}`}>View</Link>
                    </Button>

                    <DropdownMenu.Root>
                      <DropdownMenu.Trigger
                        className="text-muted-foreground hover:text-foreground hover:border-border/60 hover:bg-muted/50 flex h-8 w-8 items-center justify-center rounded-full border border-transparent transition-colors"
                        aria-label={`Profile actions for ${profile.name}`}
                      >
                        <MoreHorizontal className="size-4" />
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
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
