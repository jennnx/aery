import { Avatar, AvatarFallback, AvatarImage } from '@aery/ui/components/avatar';
import { Button } from '@aery/ui/components/button';
import { cn } from '@aery/ui/lib/utils';
import { ArrowUpRight, Globe, Loader2, Star } from 'lucide-react';
import { formatWebsite } from '@/feature/profiles/utils/format-website';
import { getInitials } from '../utils/get-initials';

interface ProfileHeaderProps {
  name: string;
  logoUrl?: string;
  websiteUrl?: string;
  isActive: boolean;
  isSwitching: boolean;
  onSwitch: () => void;
}

export function ProfileHeader({
  name,
  logoUrl,
  websiteUrl,
  isActive,
  isSwitching,
  onSwitch,
}: ProfileHeaderProps) {
  const initials = getInitials(name);
  const websiteInfo = formatWebsite(websiteUrl);

  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
      <div className="space-y-4 md:max-w-2xl">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'flex items-center gap-2 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
              isActive
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-300'
                : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300'
            )}
          >
            <span
              className={cn(
                'relative flex size-1.5 rounded-full',
                isActive ? 'bg-emerald-500' : 'bg-amber-500'
              )}
            >
              {isActive && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              )}
            </span>
            {isActive ? 'Active Profile' : 'Inactive'}
          </div>
          {websiteInfo ? (
            <a
              href={websiteInfo.href}
              target="_blank"
              rel="noreferrer"
              className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
            >
              <Globe className="size-3.5" />
              <span className="truncate">{websiteInfo.label}</span>
              <ArrowUpRight className="size-3.5" />
            </a>
          ) : (
            <span className="text-muted-foreground text-sm">Website pending setup</span>
          )}
        </div>

        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16 border border-border/50 shadow-sm">
            {logoUrl ? (
              <AvatarImage src={logoUrl} alt={name} />
            ) : (
              <AvatarFallback className="bg-muted text-xl font-semibold">{initials}</AvatarFallback>
            )}
          </Avatar>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{name}</h1>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {!isActive && (
          <Button onClick={onSwitch} disabled={isSwitching} className="h-9 gap-2 px-4 shadow-sm">
            {isSwitching ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Star className="size-4" />
            )}
            {isSwitching ? 'Switching…' : 'Set as Active'}
          </Button>
        )}
        {isActive && (
          <Button
            variant="outline"
            disabled
            className="h-9 gap-2 px-4 shadow-sm bg-background border-emerald-200 text-emerald-700 opacity-100"
          >
            <Star className="size-4 fill-current" />
            Current Profile
          </Button>
        )}
      </div>
    </div>
  );
}
