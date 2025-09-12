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
      <ChatContainer ref={ref} {...containerProps}>
        {content ? (
          <div
            className={cn(
              scrollContent ? 'flex flex-1 overflow-y-auto' : undefined,
              contentClassName
            )}
          >
            {content}
          </div>
        ) : null}
        {children}
      </ChatContainer>
    );
  }
);

QuizSurface.displayName = 'QuizSurface';

export { QuizSurface };
