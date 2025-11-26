import { cn } from '@aery/ui/lib/utils';

export function UniversalMainPadding({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('h-full w-full px-4 py-8 md:px-6 lg:px-10 xl:px-12', className)}>
      {children}
    </div>
  );
}
