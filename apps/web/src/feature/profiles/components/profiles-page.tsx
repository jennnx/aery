import { Link } from 'react-router';
import { ArrowUpRight, Plus } from 'lucide-react';

import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@aery/ui/components/avatar';
import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import { Separator } from '@aery/ui/components/separator';
import { ProfilesList } from '@/feature/profiles/components/profiles-list';
import { useAuthState } from '@/hooks/use-auth-state';
import { formatWebsite } from '@/feature/profiles/utils/format-website';
import { getInitials } from '@/feature/profiles/utils/get-initials';

export default function ProfilesPage() {
  const { activeBusinessProfile } = useAuthState();
  const website = activeBusinessProfile
    ? formatWebsite(activeBusinessProfile.websiteUrl)
    : null;
  const initials = activeBusinessProfile
    ? getInitials(activeBusinessProfile.name)
    : null;

  return (
    <UniversalMainPadding className="py-10">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-10">
        <section className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-4">
            <Badge
              variant="outline"
              className="border-border/60 bg-muted/30 text-muted-foreground w-fit rounded-full px-3 py-1 text-[11px] font-medium tracking-[0.3em] uppercase"
            >
              Workspace
            </Badge>
            <div className="space-y-3">
              <h1 className="text-3xl font-semibold tracking-tight">
                Business profiles
              </h1>
              <p className="text-muted-foreground max-w-2xl text-sm">
                Keep every brand you manage organized with dedicated profiles.
                Switch between them to tailor quiz content, branding, and
                integrations for each client.
              </p>
            </div>
            <ul className="text-muted-foreground grid gap-3 text-xs sm:grid-cols-2">
              <li className="flex items-start gap-2">
                <span className="bg-primary/80 mt-1 inline-flex size-1.5 rounded-full" />
                <span>
                  Draft with confidence—each profile stores its own brand voice
                  and asset library.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="bg-primary/80 mt-1 inline-flex size-1.5 rounded-full" />
                <span>
                  Share polished experiences faster with reusable settings and
                  integrations per brand.
                </span>
              </li>
            </ul>
          </div>
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
            <Button size="lg" asChild>
              <Link to="/profiles/new">
                <Plus className="size-4" />
                New profile
              </Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link to="/new-quiz">
                Start from a quiz template
                <ArrowUpRight className="size-4" />
              </Link>
            </Button>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.2fr_minmax(0,1fr)]">
          <div className="space-y-6">
            <Card className="border-border/60 bg-background/80 shadow-sm">
              <CardHeader className="flex flex-col gap-5 pb-0 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
                <div className="flex items-center gap-4">
                  <Avatar className="border-border/50 bg-background h-12 w-12 border shadow-sm">
                    {activeBusinessProfile?.logoUrl ? (
                      <AvatarImage
                        src={activeBusinessProfile.logoUrl}
                        alt={activeBusinessProfile.name}
                      />
                    ) : (
                      <AvatarFallback className="bg-muted text-sm font-semibold">
                        {initials ?? 'AP'}
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <div className="space-y-1">
                    <CardTitle className="text-base font-semibold">
                      {activeBusinessProfile?.name ?? 'Active profile'}
                    </CardTitle>
                    <CardDescription>
                      {activeBusinessProfile
                        ? 'Your quizzes and automations will use this profile by default.'
                        : 'You have not set an active profile yet.'}
                    </CardDescription>
                  </div>
                </div>
                {activeBusinessProfile ? (
                  <Button variant="ghost" size="sm" asChild>
                    <Link to={`/profiles/${activeBusinessProfile._id}`}>
                      Manage profile
                      <ArrowUpRight className="size-4" />
                    </Link>
                  </Button>
                ) : null}
              </CardHeader>
              <CardContent className="grid gap-4 pt-6 text-sm">
                <div className="grid gap-1">
                  <span className="text-muted-foreground text-[11px] font-medium tracking-[0.3em] uppercase">
                    Website
                  </span>
                  {website ? (
                    <a
                      href={website.href}
                      target="_blank"
                      rel="noreferrer"
                      className="text-foreground hover:text-primary inline-flex items-center gap-1 text-sm font-medium transition-colors"
                    >
                      {website.label}
                      <ArrowUpRight className="size-3" />
                    </a>
                  ) : (
                    <span className="text-muted-foreground">
                      Add a website to personalize quiz sharing and embeds.
                    </span>
                  )}
                </div>
                <Separator className="bg-border/80" />
                <div className="grid gap-1">
                  <span className="text-muted-foreground text-[11px] font-medium tracking-[0.3em] uppercase">
                    Next steps
                  </span>
                  <p className="text-muted-foreground">
                    Use profiles to separate tone, integrations, and lead
                    routing. Switching profiles instantly updates the editor and
                    analytics views.
                  </p>
                </div>
              </CardContent>
            </Card>

            <ProfilesList />
          </div>

          <Card className="border-border/60 bg-muted/30 shadow-sm">
            <CardHeader className="space-y-3">
              <CardTitle className="text-base font-semibold">
                Pro tips for polished profiles
              </CardTitle>
              <CardDescription>
                A few reminders to keep every brand workspace crisp and on
                message.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-muted-foreground space-y-4 text-sm">
              <div className="space-y-2">
                <p className="text-foreground font-medium">Brand basics</p>
                <p>
                  Upload a logo or pick initials so teammates can spot the right
                  workspace instantly.
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-foreground font-medium">Tone & prompts</p>
                <p>
                  Align AI outputs with your brand voice by refining the default
                  writing guidance inside each profile.
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-foreground font-medium">Launch faster</p>
                <p>
                  Reuse integrations and lead handoff rules for future
                  quizzes—no need to reconfigure every time.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </UniversalMainPadding>
  );
}
