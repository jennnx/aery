import * as React from 'react';
import {
  ChatContainer,
  type ChatContainerProps,
} from '@aery/ui/components/chat-container';
import { cn } from '@aery/ui/lib/utils';

export interface QuizSurfaceProps
  extends Omit<ChatContainerProps, 'children' | 'content'> {
  /** Main scrollable content area (e.g., history/messages) */
  content?: React.ReactNode;
  /** When true (default), wraps `content` with flex-1 and overflow-y-auto */
  scrollContent?: boolean;
  /** Optional class for the content wrapper */
  contentClassName?: string;
  /** Children are rendered between content and footer for extra flexibility */
  children?: React.ReactNode;
}

const QuizSurface = React.forwardRef<HTMLDivElement, QuizSurfaceProps>(
  (
    {
      content,
      scrollContent = true,
      contentClassName,
      children,
      ...containerProps
    },
    ref
  ) => {
    return (
      <ChatContainer
        ref={ref}
        {...containerProps}
        className={cn(
          'relative px-3 py-4 sm:px-6 sm:py-8',
          containerProps.className
        )}
      >
        <div className="bg-card/80 relative flex h-full w-full flex-col overflow-hidden rounded-lg border border-[var(--border)] shadow-[0_12px_48px_rgba(15,23,42,0.06)] backdrop-blur-sm">
          {content ? (
            <div
              className={cn(
                'flex flex-1 flex-col px-4 py-6 sm:px-8 sm:py-10',
                scrollContent ? 'overflow-y-auto' : undefined,
                contentClassName
              )}
            >
              {content}
            </div>
          ) : null}
          {children ? (
            <div className="bg-background/70 border-t border-[var(--border)] px-4 py-4 sm:px-6">
              {children}
            </div>
          ) : null}
        </div>
      </ChatContainer>
    );
  }
);

QuizSurface.displayName = 'QuizSurface';

export { QuizSurface };
