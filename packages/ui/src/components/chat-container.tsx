import * as React from 'react';
import { cn } from '../lib/utils';

export interface ChatContainerProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Optional fixed height. If omitted, the container will expand to its parent.
   * When provided, internal scroll areas are sized accordingly.
   */
  heightClassName?: string;
}

/**
 * ChatContainer is a layout primitive that provides a polished chat surface:
 * - neutral background surface
 * - centered column with responsive max width
 */
const ChatContainer = React.forwardRef<HTMLDivElement, ChatContainerProps>(
  ({ className, heightClassName, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'bg-background text-foreground relative flex',
          heightClassName ?? 'h-full',
          className
        )}
        {...props}
      >
        <div
          className={cn(
            'relative z-10 mx-auto flex h-full min-h-0 w-full max-w-2xl flex-1 flex-col'
          )}
          style={{ minHeight: 0 }}
        >
          {children}
        </div>
      </div>
    );
  }
);

ChatContainer.displayName = 'ChatContainer';

export { ChatContainer };
