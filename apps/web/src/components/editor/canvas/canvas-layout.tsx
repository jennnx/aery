import { cn } from '@aery/ui/lib/utils';
import type { ReactNode } from 'react';

interface CanvasLayoutProps {
  children: ReactNode;
  className?: string;
}

/**
 * Common layout wrapper for all editor canvas tabs.
 * Provides consistent padding and scrolling behavior.
 */
export function CanvasLayout({ children, className }: CanvasLayoutProps) {
  return (
    <div
      className={cn(
        'mx-auto h-full w-full max-w-7xl overflow-auto px-8',
        className
      )}
    >
      {children}
    </div>
  );
}
