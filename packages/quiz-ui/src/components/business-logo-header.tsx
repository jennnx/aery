import { cn } from '@aery/ui/lib/utils';

export interface BusinessLogoHeaderProps {
  logoUrl?: string;
  placement?: 'top-left' | 'top-right';
}

export function BusinessLogoHeader({ logoUrl, placement = 'top-left' }: BusinessLogoHeaderProps) {
  if (!logoUrl) return null;

  return (
    <div
      className={cn(
        'flex w-full pt-4 lg:pt-8 pb-4 px-24',
        placement === 'top-right' ? 'justify-end' : 'justify-start'
      )}
      style={{ backgroundColor: 'var(--background)' }}
    >
      <img src={logoUrl} alt="Business logo" className="h-16 w-auto" loading="lazy" />
    </div>
  );
}
