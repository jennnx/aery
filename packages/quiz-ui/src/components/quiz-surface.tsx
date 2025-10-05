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
          'relative px-0 py-0 sm:px-0 sm:py-0',
          containerProps.className
        )}
      >
        <div className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden">
          {content ? (
            scrollContent ? (
              <div className="min-h-0 flex-1 overflow-y-auto">
                <div
                  className={cn(
                    'flex min-h-full flex-col px-4 py-6 sm:px-8 sm:py-10',
                    contentClassName
                  )}
                >
                  {content}
                </div>
              </div>
            ) : (
              <div
                className={cn(
                  'flex flex-1 flex-col px-4 py-6 sm:px-8 sm:py-10',
                  contentClassName
                )}
              >
                {content}
              </div>
            )
          ) : null}
          {children ? (
            <div className="px-4 py-4 sm:px-6">{children}</div>
          ) : null}
          {showAeryWatermark ? (
            <div className="flex justify-center border-t border-white/20 px-4 pb-6 sm:px-8">
              <a
                href="https://tryaery.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/80 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-[0_6px_24px_rgba(15,23,42,0.08)] backdrop-blur transition-colors hover:text-slate-700"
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
