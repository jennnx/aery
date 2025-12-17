import { cn } from '@aery/ui/lib/utils';

export interface BusinessLogoHeaderProps {
  logoUrl?: string;
  placement?: 'top-left' | 'top-right';
}

export function BusinessLogoHeader({ logoUrl, placement = 'top-left' }: BusinessLogoHeaderProps) {
  if (!logoUrl) return null;

  return (
    <div
      className={cn('flex w-full', placement === 'top-right' ? 'justify-end' : 'justify-start')}
      style={{ backgroundColor: 'var(--background)' }}
    >
      <img src={logoUrl} alt="Business logo" className="h-8 w-auto" loading="lazy" />
    </div>
  );
}
