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
      className={cn(
        'h-full w-full px-2 py-8 md:px-4 lg:px-8 xl:px-10',
        className
      )}
    >
      {children}
    </div>
  );
}
