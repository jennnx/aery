import type { AssistantLogo } from '@aery/types';
import { Sparkles } from 'lucide-react';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@aery/ui/components/avatar';
import { cn } from '@aery/ui/lib/utils';

interface AssistantAvatarProps {
  config: AssistantLogo | undefined;
  imageUrl: string | undefined;
  className?: string;
}

export function AssistantAvatar({
  config,
  imageUrl,
  className,
}: AssistantAvatarProps) {
  const type = config?.type ?? 'sparkle';

  if (type === 'none') {
    return null;
  }

  // If no config but we have an imageUrl, use it (backwards compatibility for onboarding/new-quiz/profile flows)
  if (!config && imageUrl) {
    return (
      <Avatar className={cn('rounded-none', className)}>
        <AvatarImage alt="" className="mt-0 mb-0" src={imageUrl} />
        <AvatarFallback>
          <Sparkles className="h-5 w-5" strokeWidth={2} />
        </AvatarFallback>
      </Avatar>
    );
  }

  if (type === 'sparkle') {
    return (
      <Avatar className={cn('ring-border size-9 ring-1', className)}>
        <AvatarImage alt="" className="mt-0 mb-0" src={undefined} />
        <AvatarFallback className="bg-[var(--primary)] text-[var(--primary-foreground)]">
          <Sparkles className="h-5 w-5" strokeWidth={2} />
        </AvatarFallback>
      </Avatar>
    );
  }
  if (type === 'initials' && config?.initials) {
    return (
      <Avatar className={cn('ring-border size-9 ring-1', className)}>
        <AvatarImage alt="" className="mt-0 mb-0" src={undefined} />
        <AvatarFallback className="bg-[var(--primary)] text-sm font-semibold text-[var(--primary-foreground)]">
          {config.initials.toUpperCase()}
        </AvatarFallback>
      </Avatar>
    );
  }

  if (type === 'image' && imageUrl) {
    return (
      <Avatar className={cn('rounded-none', className)}>
        <AvatarImage alt="" className="mt-0 mb-0" src={imageUrl} />
        <AvatarFallback>
          <Sparkles className="h-5 w-5" strokeWidth={2} />
        </AvatarFallback>
      </Avatar>
    );
  }

  // Fallback to sparkles
  return (
    <Avatar className={cn('ring-border size-9 ring-1', className)}>
      <AvatarFallback className="bg-[var(--primary)] text-[var(--primary-foreground)]">
        <Sparkles className="h-5 w-5" strokeWidth={2} />
      </AvatarFallback>
    </Avatar>
  );
}
