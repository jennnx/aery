import { cn } from '@aery/ui/lib/utils';

export function UniversalMainPadding({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn('h-full w-full px-2 md:px-4 lg:px-6 xl:px-8', className)}
    >
      {children}
    </div>
  );
}
