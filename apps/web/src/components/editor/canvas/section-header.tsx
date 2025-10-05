import type { ComponentType, ReactNode } from 'react';
import { cn } from '@aery/ui/lib/utils';

type IconComponent = ComponentType<{ className?: string }>;

interface SectionHeaderProps {
  icon: IconComponent;
  pillLabel: string;
  title: ReactNode;
  subtitle?: ReactNode;
  className?: string;
  wrapTitleInHeading?: boolean;
  titleClassName?: string;
}

export function SectionHeader({
  icon: Icon,
  pillLabel,
  title,
  subtitle,
  className,
  wrapTitleInHeading = true,
  titleClassName,
}: SectionHeaderProps) {
  return (
    <header className={cn('space-y-2', className)}>
      <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-600">
        <Icon className="h-3 w-3" /> {pillLabel}
      </div>
      <div>
        {wrapTitleInHeading ? (
          <h1
            className={cn(
              'text-xl font-semibold text-slate-900',
              titleClassName
            )}
          >
            {title}
          </h1>
        ) : (
          <div
            className={cn(
              'text-xl font-semibold text-slate-900',
              titleClassName
            )}
          >
            {title}
          </div>
        )}
        {subtitle ? (
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        ) : null}
      </div>
    </header>
  );
}
