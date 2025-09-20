import { cn } from '@aery/ui/lib/utils';

type ContainerProps = {
  children: React.ReactNode;
  className?: string;
  narrow?: boolean;
  /**
   * When true, the container spans the full width instead of Tailwind's
   * responsive `container` max widths. Horizontal padding stays in place.
   */
  fullWidth?: boolean;
  /**
   * Controls whether standard horizontal padding is applied.
   * Defaults to true.
   */
  withPadding?: boolean;
};

export function Container({
  children,
  className,
  narrow = false,
  fullWidth = false,
  withPadding = true,
}: ContainerProps) {
  const horizontalPadding = withPadding ? 'px-4 sm:px-6 lg:px-8' : '';

  return (
    <div
      className={cn(
        fullWidth
          ? cn('mx-auto w-full', horizontalPadding)
          : cn('container mx-auto', horizontalPadding),
        !fullWidth && narrow ? 'max-w-3xl' : '',
        className
      )}
    >
      {children}
    </div>
  );
}
