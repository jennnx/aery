import { memo } from 'react';
import { cn } from '../lib/utils';

interface ResultsMDXProps {
  children: React.ReactNode;
  className?: string;
}

export const ResultsMDX = memo(({ className, children }: ResultsMDXProps) => {
  return <div className={cn('max-w-none prose leading-relaxed', className)}>{children}</div>;
});

ResultsMDX.displayName = 'ResultsMDX';
