import { Avatar, AvatarFallback, AvatarImage } from '@aery/ui/components/avatar';
import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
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
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 items-center gap-4">
        <Avatar className="border-border/40 h-12 w-12 border">
          {logoUrl ? (
            <AvatarImage src={logoUrl} alt={name} />
          ) : (
            <AvatarFallback className="bg-muted text-sm font-semibold">
              {initials}
            </AvatarFallback>
          )}
        </Avatar>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight">{name}</h1>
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
            <span className="text-muted-foreground text-sm">Website pending setup</span>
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
          <Button onClick={onSwitch} disabled={isSwitching} size="sm">
            {isSwitching ? <Loader2 className="size-4 animate-spin" /> : null}
            {isSwitching ? 'Switching…' : 'Set active'}
          </Button>
        )}
      </div>
    </div>
  );
}
