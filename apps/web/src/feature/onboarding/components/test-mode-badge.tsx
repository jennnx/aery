import { cn } from '@aery/ui/lib/utils';

type TestModeBadgeProps = {
  variant?: 'fixed' | 'inline';
};

export function TestModeBadge({ variant = 'fixed' }: TestModeBadgeProps) {
  const baseClasses =
    'rounded-md bg-amber-100 px-3 py-1.5 text-sm font-medium text-amber-900 shadow-sm';
  const positionClasses = variant === 'fixed' ? 'fixed left-4 top-4 z-50' : 'ml-auto';

  return <div className={cn(baseClasses, positionClasses)}>TEST MODE</div>;
}
