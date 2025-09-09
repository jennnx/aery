import * as React from 'react';
import { cn } from '../lib/utils';

export interface ChatContainerProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Optional fixed height. If omitted, the container will expand to its parent.
   * When provided, internal scroll areas are sized accordingly.
   */
  heightClassName?: string;
  /** Whether to render the decorative background layer. Defaults to false. */
  showBackground?: boolean;
  /** Optional URL for a background image. Falls back to a CSS gradient. */
  backgroundImageUrl?: string;
  /** Optional variant. Defaults to 'default'. */
  variant?: 'default' | 'contained';
}

/**
 * ChatContainer is a layout primitive that provides a polished chat surface:
 * - background gradient layer (very subtle)
 * - constrained centered column with min/max heights
 * - internal scrollable messages region and sticky input footer slot
 */
const ChatContainer = React.forwardRef<HTMLDivElement, ChatContainerProps>(
  (
    {
      variant = 'default',
      className,
      showBackground = false,
      heightClassName,
      backgroundImageUrl,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={cn(
          'bg-background relative flex',
          variant === 'contained'
            ? 'h-full min-h-0'
            : 'min-h-screen items-center justify-center p-4',
          className
        )}
        {...props}
      >
        {showBackground && (
          <div
            className="pointer-events-none absolute inset-0 opacity-5"
            aria-hidden="true"
            style={
              backgroundImageUrl
                ? {
                    backgroundImage: `url(${backgroundImageUrl})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    backgroundRepeat: 'no-repeat',
                  }
                : {
                    background:
                      'radial-gradient(1000px 600px at 50% -10%, hsl(var(--muted)), transparent), radial-gradient(800px 400px at 10% 110%, hsl(var(--muted)), transparent)',
                  }
            }
          />
        )}

        <div
          className={cn(
            'relative z-10 mx-auto flex h-full w-full max-w-2xl flex-col',
            variant !== 'contained' && 'max-h-[85vh] min-h-[70vh]',
            heightClassName
          )}
        >
          {children}
        </div>
      </div>
    );
  }
);

ChatContainer.displayName = 'ChatContainer';

export { ChatContainer };
