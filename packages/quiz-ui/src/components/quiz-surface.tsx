import * as React from 'react';
import {
  ChatContainer,
  type ChatContainerProps,
} from '@aery/ui/components/chat-container';
import { cn } from '@aery/ui/lib/utils';
import { AERY_LOGO_SRC } from '../assets/aery-logo';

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
  /** When true, render the subtle Aery attribution badge */
  showAeryWatermark?: boolean;
}

const QuizSurface = React.forwardRef<HTMLDivElement, QuizSurfaceProps>(
  (
    {
      content,
      scrollContent = true,
      contentClassName,
      children,
      showAeryWatermark = false,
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
          {showAeryWatermark ? (
            <div className="pointer-events-none absolute right-4 bottom-3 sm:right-6 sm:bottom-4">
              <a
                href="https://tryaery.com"
                target="_blank"
                rel="noreferrer"
                className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/80 px-3 py-1 text-[11px] font-medium text-slate-600 shadow-[0_6px_24px_rgba(15,23,42,0.08)] backdrop-blur transition-colors hover:text-slate-700"
              >
                <span>Made with Aery</span>
                <img
                  src={AERY_LOGO_SRC}
                  alt="Aery logo"
                  className="h-4 w-4"
                  loading="lazy"
                />
              </a>
            </div>
          ) : null}
        </div>
      </ChatContainer>
    );
  }
);

QuizSurface.displayName = 'QuizSurface';

export { QuizSurface };
