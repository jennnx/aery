import * as React from 'react';
import type { QuizTheme, AssistantLogo } from '@aery/types';
import { QuizThemeProvider } from './quiz-theme-provider';
import { QuizSurface, type QuizSurfaceProps } from './quiz-surface';
import { cn } from '@aery/ui/lib/utils';
import {
  QuestionComposer,
  type QuestionComposerProps,
} from './question-composer';
import { AssistantMessage, UserMessage } from './message';

export type QuizChatMessage = {
  id: string;
  role: 'assistant' | 'user';
  content: React.ReactNode;
  assistantLogoSrc?: string;
  messageClassName?: string;
  messageContentClassName?: string;
};

export interface QuizRendererProps {
  theme: QuizTheme;
  logoUrl?: string;
  assistantLogo?: AssistantLogo;
  messages?: ReadonlyArray<QuizChatMessage>;
  composer?: Omit<QuestionComposerProps, 'logoUrl'>;
  footerSlot?: React.ReactNode;
  surfaceProps?: Omit<
    QuizSurfaceProps,
    'content' | 'children' | 'showAeryWatermark'
  >;
  surfaceContentClassName?: string;
  // Optional subtle progress indicator at the top of the surface content
  progress?: {
    currentIndex: number; // zero-based current question index
    total: number; // total number of questions
    visible?: boolean; // allow caller to explicitly show/hide; defaults true
  };
  displayAeryLogo?: boolean;
}

export function QuizRenderer({
  theme,
  logoUrl,
  assistantLogo,
  messages,
  composer,
  footerSlot,
  surfaceProps,
  surfaceContentClassName,
  progress,
  displayAeryLogo = false,
}: QuizRendererProps) {
  const surfaceContent = React.useMemo(() => {
    const showProgress = progress ? progress.visible !== false : false;
    const clampedTotal = Math.max(0, progress?.total ?? 0);
    const clampedIndex = Math.min(
      Math.max(0, progress?.currentIndex ?? 0),
      Math.max(0, clampedTotal - 1)
    );
    const value =
      clampedTotal > 0 ? ((clampedIndex + 1) / clampedTotal) * 100 : 0;

    // Determine assistant logo image URL based on config type
    const assistantLogoImageUrl =
      assistantLogo?.type === 'image' ? logoUrl : undefined;

    return (
      <div className="flex h-full min-h-0 flex-col">
        {showProgress ? (
          <div className="mb-3 sm:mb-4">
            <div className="flex items-center justify-between pb-1">
              <div className="text-foreground/60 text-xs font-medium">
                {clampedTotal > 0
                  ? `${clampedIndex + 1} / ${clampedTotal}`
                  : ''}
              </div>
            </div>
            {/* progress bar */}
            <div
              className="h-1.5 w-full overflow-hidden rounded-full"
              style={{
                backgroundColor:
                  'color-mix(in oklab, var(--primary) 20%, var(--background) 80%)',
              }}
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.max(0, Math.min(100, value))}%`,
                  backgroundColor: 'var(--primary)',
                  transition: 'width 160ms ease-out',
                }}
              />
            </div>
          </div>
        ) : null}
        <div className="flex min-h-0 flex-1 flex-col gap-6">
          {messages?.map(message => {
            if (message.role === 'assistant') {
              return (
                <AssistantMessage
                  key={message.id}
                  message={message.content}
                  assistantLogoSrc={
                    message.assistantLogoSrc !== undefined
                      ? message.assistantLogoSrc
                      : assistantLogoImageUrl
                  }
                  assistantLogoConfig={assistantLogo}
                  messageClassName={message.messageClassName}
                  messageContentClassName={message.messageContentClassName}
                />
              );
            }
            return (
              <UserMessage
                key={message.id}
                message={message.content}
                messageClassName={message.messageClassName}
                messageContentClassName={message.messageContentClassName}
              />
            );
          })}
        </div>
      </div>
    );
  }, [messages, logoUrl, assistantLogo, progress]);

  const { contentClassName: surfaceContentClassNameProp, ...surfaceRest } =
    surfaceProps ?? {};
  const mergedSurfaceContentClassName = cn(
    surfaceContentClassNameProp,
    surfaceContentClassName
  );

  return (
    <QuizThemeProvider theme={theme} className="h-full w-full">
      <QuizSurface
        {...surfaceRest}
        showAeryWatermark={displayAeryLogo}
        contentClassName={mergedSurfaceContentClassName}
        content={surfaceContent}
      >
        {composer ? (
          <div className="flex-none">
            <QuestionComposer {...composer} />
          </div>
        ) : null}
        {footerSlot}
      </QuizSurface>
    </QuizThemeProvider>
  );
}
