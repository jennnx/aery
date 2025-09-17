import { cn } from '@aery/ui/lib/utils';

export function Container({
  children,
  className,
  narrow = false,
}: {
  children: React.ReactNode;
  className?: string;
  narrow?: boolean;
}) {
  return (
    <div
      className={cn(
        'container mx-auto px-4 sm:px-6 lg:px-8',
        narrow ? 'max-w-3xl' : '',
        className
      )}
    >
      {children}
    </div>
  );
}
