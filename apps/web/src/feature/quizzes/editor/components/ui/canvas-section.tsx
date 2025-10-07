import type { ReactNode } from 'react';
import { cn } from '@aery/ui/lib/utils';

type CanvasSectionVariant = 'card' | 'soft';

interface CanvasSectionProps {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  variant?: CanvasSectionVariant;
}

export { CanvasSwitch } from './canvas-switch';

export function CanvasSection({
  title,
  subtitle,
  actions,
  children,
  className,
  contentClassName,
  variant = 'card',
}: CanvasSectionProps) {
  const surfaceClass =
    variant === 'card'
      ? 'rounded-xl border border-slate-200 bg-white shadow-sm'
      : 'rounded-xl bg-white/70 ring-1 ring-slate-200/70';

  return (
    <section className={cn('space-y-4', className)}>
      <div className={cn(surfaceClass, 'p-6')}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            {subtitle ? (
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {subtitle}
              </p>
            ) : null}
          </div>
          {actions ? (
            <div className="flex shrink-0 items-center gap-2">{actions}</div>
          ) : null}
        </div>
        <div className={cn('mt-5 space-y-4', contentClassName)}>{children}</div>
      </div>
    </section>
  );
}
