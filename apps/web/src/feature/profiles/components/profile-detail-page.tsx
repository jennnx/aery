import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useMutation, useQuery } from 'convex/react';
import type { Id } from '@aery/backend/_generated/dataModel';
import { api } from '@aery/backend/_generated/api';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@aery/ui/components/avatar';
import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import { Response } from '@aery/ui/components/ai-elements/response';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@aery/ui/components/collapsible';
import { Skeleton } from '@aery/ui/components/skeleton';
import { toast } from '@aery/ui/components/sonner';
import { cn } from '@aery/ui/lib/utils';
import {
  ArrowUpRight,
  ChevronDown,
  Globe,
  Loader2,
  Pencil,
  Star,
} from 'lucide-react';
import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { MarkdownEditor } from '@/feature/quizzes/editor/components/ui/markdown-editor';
import { useAuthState } from '@/hooks/use-auth-state';
import { formatWebsite } from '@/feature/profiles/utils/format-website';

export default function ProfileDetailPage() {
  const params = useParams<{ profileId: string }>();
  const rawProfileId = params.profileId;
  const profileId = rawProfileId as Id<'businessProfiles'> | undefined;

  const profile = useQuery(
    api.businessProfiles.queries.getBusinessProfileById,
    profileId ? { businessProfileId: profileId } : 'skip'
  );

  const { activeBusinessProfileId } = useAuthState();
  const setActiveBusinessProfile = useMutation(
    api.businessProfiles.mutations.setActiveBusinessProfile
  );
  const updateBusinessResearch = useMutation(
    api.businessProfiles.mutations.updateBusinessResearch
  );
  const [isSwitching, setIsSwitching] = useState(false);
  const [isResearchOpen, setIsResearchOpen] = useState(false);
  const [isEditingResearch, setIsEditingResearch] = useState(false);
  const [researchDraft, setResearchDraft] = useState('');
  const [isSavingResearch, setIsSavingResearch] = useState(false);

  const isLoading = profileId ? profile === undefined : false;

  const websiteInfo = useMemo(
    () => (profile ? formatWebsite(profile.websiteUrl) : null),
    [profile]
  );

  const initials = profile ? getInitials(profile.name) : null;
  const isActive = profile ? profile._id === activeBusinessProfileId : false;
  const researchValue = profile?.research ?? '';

  useEffect(() => {
    if (!isEditingResearch) {
      setResearchDraft(researchValue);
    }
  }, [isEditingResearch, researchValue]);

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
      const message =
        error instanceof Error
          ? error.message
          : 'Please try again in a moment.';
      toast.error('Unable to switch profiles', {
        description: message,
      });
    } finally {
      setIsSwitching(false);
    }
  }, [profile, activeBusinessProfileId, setActiveBusinessProfile]);

  const handleStartEditingResearch = useCallback(() => {
    setResearchDraft(researchValue);
    setIsResearchOpen(true);
    setIsEditingResearch(true);
  }, [researchValue]);

  const handleCancelResearchEdit = useCallback(() => {
    setResearchDraft(researchValue);
    setIsEditingResearch(false);
  }, [researchValue]);

  const handleSaveResearch = useCallback(async () => {
    if (!profile) return;
    if (researchDraft === researchValue) {
      setIsEditingResearch(false);
      return;
    }

    setIsSavingResearch(true);
    try {
      await updateBusinessResearch({
        businessProfileId: profile._id,
        research: researchDraft,
      });
      toast.success('Research updated', {
        description: 'Business research notes were saved.',
      });
      setIsEditingResearch(false);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Please try again in a moment.';
      toast.error('Unable to save research', {
        description: message,
      });
    } finally {
      setIsSavingResearch(false);
    }
  }, [profile, researchDraft, researchValue, updateBusinessResearch]);

  const isResearchChanged = researchDraft !== researchValue;

  if (!profileId) {
    return <Navigate to="/profiles" replace />;
  }

  if (isLoading) {
    return (
      <UniversalMainPadding className="py-8 pb-16">
        <div className="space-y-6">
          <Skeleton className="h-10 w-36" />
          <Card className="bg-background/60 border-border/60 border p-8 shadow-sm">
            <div className="flex items-center gap-6">
              <Skeleton className="h-16 w-16 rounded-full" />
              <div className="space-y-3">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-40" />
              </div>
            </div>
          </Card>
          <Card className="bg-background/60 border-border/60 border p-8 shadow-sm">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="mt-4 h-20 w-full" />
          </Card>
        </div>
      </UniversalMainPadding>
    );
  }

  if (!profile) {
    return (
      <UniversalMainPadding className="py-8 pb-16">
        <Card className="bg-background/60 border-border/60 border p-10 text-center shadow-sm">
          <div className="space-y-4">
            <p className="text-lg font-semibold">Profile not found</p>
            <p className="text-muted-foreground text-sm">
              The profile you’re looking for may have been removed or you no
              longer have access.
            </p>
            <div>
              <Button asChild>
                <Link to="/profiles">Back to profiles</Link>
              </Button>
            </div>
          </div>
        </Card>
      </UniversalMainPadding>
    );
  }

  return (
    <UniversalMainPadding className="overflow-y-auto py-8 pb-16">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar className="border-border/40 h-12 w-12 border">
              {profile.logoUrl ? (
                <AvatarImage src={profile.logoUrl} alt={profile.name} />
              ) : (
                <AvatarFallback className="bg-muted text-sm font-semibold">
                  {initials}
                </AvatarFallback>
              )}
            </Avatar>
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-semibold tracking-tight">
                {profile.name}
              </h1>
              {websiteInfo ? (
                <a
                  href={websiteInfo.href}
                  target="_blank"
                  rel="noreferrer"
                  className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
                >
                  <Globe className="size-3.5" />
                  <span className="truncate">{websiteInfo.label}</span>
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
            {isActive ? (
              <Badge
                variant="secondary"
                className="flex items-center gap-1 rounded-full px-3 py-0.5 text-xs"
              >
                <Star className="size-3" fill="currentColor" />
                Active profile
              </Badge>
            ) : (
              <Button
                onClick={handleSwitchProfile}
                disabled={isSwitching}
                size="sm"
              >
                {isSwitching ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : null}
                {isSwitching ? 'Switching…' : 'Set active'}
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card className="bg-background/60 border-border/60 border shadow-sm md:col-span-2">
            <CardHeader>
              <CardTitle>Summary</CardTitle>
              <CardDescription>Overview generated by Aery</CardDescription>
            </CardHeader>
            <CardContent>
              {profile.summary ? (
                <p className="text-foreground text-base leading-relaxed">
                  {profile.summary}
                </p>
              ) : (
                <p className="text-muted-foreground text-sm">
                  A summary will appear here after Aery finishes profiling this
                  business.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="bg-background/60 border-border/60 border shadow-sm">
            <CardHeader>
              <CardTitle>Metadata</CardTitle>
              <CardDescription>Key details</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Status</span>
                  <span className="inline-flex items-center gap-1">
                    <span
                      className={`inline-block size-1.5 rounded-full ${isActive ? 'bg-emerald-500/80' : 'bg-amber-500/80'}`}
                    />
                    {isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Website</span>
                  {websiteInfo ? (
                    <a
                      href={websiteInfo.href}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-foreground truncate text-right"
                    >
                      {websiteInfo.label}
                    </a>
                  ) : (
                    <span>—</span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Collapsible
          open={isResearchOpen}
          onOpenChange={setIsResearchOpen}
          className="w-full"
        >
          <Card className="bg-background/60 border-border/60 border shadow-sm">
            <CardHeader className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <CardTitle>Full Research</CardTitle>
                <CardDescription>
                  Structured notes from Aery’s agents
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                {isEditingResearch ? (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCancelResearchEdit}
                      disabled={isSavingResearch}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleSaveResearch}
                      disabled={isSavingResearch || !isResearchChanged}
                    >
                      {isSavingResearch ? (
                        <Loader2 className="mr-2 size-4 animate-spin" />
                      ) : null}
                      Save
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleStartEditingResearch}
                    aria-label="Edit business research"
                  >
                    <Pencil className="size-4" />
                  </Button>
                )}
                <CollapsibleTrigger asChild>
                  <Button
                    variant="ghost"
                    className="gap-2 text-sm"
                    aria-expanded={isResearchOpen}
                    disabled={isEditingResearch}
                  >
                    {isResearchOpen ? 'Hide details' : 'View details'}
                    <ChevronDown
                      className={cn(
                        'size-4 transition-transform',
                        isResearchOpen && 'rotate-180'
                      )}
                    />
                  </Button>
                </CollapsibleTrigger>
              </div>
            </CardHeader>
            <CollapsibleContent>
              <CardContent className="pt-0">
                {isEditingResearch ? (
                  <div className="border-border/60 bg-muted/30 text-foreground rounded-2xl border p-4">
                    <MarkdownEditor
                      value={researchDraft}
                      onChange={setResearchDraft}
                      namespace="BusinessResearchEditor"
                      ariaLabel="Business research"
                      contentClassName="min-h-[280px]"
                      className="border-none bg-transparent shadow-none"
                      placeholder={
                        <div className="pointer-events-none px-4 py-3 text-sm text-slate-400 select-none">
                          Capture the highlights, structure with headings, and
                          use lists for clarity.
                        </div>
                      }
                    />
                  </div>
                ) : profile.research ? (
                  <div className="border-border/60 bg-muted/30 text-foreground rounded-2xl border p-6 text-sm leading-6 break-words whitespace-pre-wrap">
                    <Response>{profile.research}</Response>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    Once Aery’s agents finish researching, the full transcript
                    will be available here.
                  </p>
                )}
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>
      </div>
    </UniversalMainPadding>
  );
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return (words[0]![0]! + words[1]![0]!).toUpperCase();
}
