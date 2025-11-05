import type { AssistantLogo, AssistantLogoDraft, QuizTheme } from '@aery/types';
import { cn } from '@aery/ui/lib/utils';
import { ArrowRight } from 'lucide-react';
import * as React from 'react';
import { BusinessLogoHeader } from './business-logo-header';
import { AssistantMessage, UserMessage } from './message';
import { QuestionComposer, type QuestionComposerProps } from './question-composer';
import { QuizSurface, type QuizSurfaceProps } from './quiz-surface';
import { QuizThemeProvider } from './quiz-theme-provider';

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
  assistantLogo?: AssistantLogo | AssistantLogoDraft;
  businessLogoUrl?: string;
  businessLogoPlacement?: 'top-left' | 'top-right';
  /** When true, renders business logo inside the constrained content area (for build preview) */
  businessLogoInContent?: boolean;
  messages?: ReadonlyArray<QuizChatMessage>;
  composer?: Omit<QuestionComposerProps, 'logoUrl'>;
  // When provided, the composer is replaced by a completion CTA button
  completionCta?: {
    label?: string;
    onClick?: () => void;
    disabled?: boolean;
  };
  footerSlot?: React.ReactNode;
  surfaceProps?: Omit<QuizSurfaceProps, 'content' | 'children' | 'showAeryWatermark'>;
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
  businessLogoUrl,
  businessLogoPlacement,
  businessLogoInContent = false,
  messages,
  composer,
  completionCta,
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
    const value = clampedTotal > 0 ? ((clampedIndex + 1) / clampedTotal) * 100 : 0;

    // Determine assistant logo image URL based on config type
    const assistantLogoImageUrl = assistantLogo?.type === 'image' ? logoUrl : undefined;

    // Logo inside content (for build preview)
    const logoInContent =
      businessLogoInContent && businessLogoUrl ? (
        <div
          className={cn(
            'flex w-full pb-2',
            businessLogoPlacement === 'top-right' ? 'justify-end' : 'justify-start'
          )}
        >
          <img src={businessLogoUrl} alt="Business logo" className="h-8 w-auto" loading="lazy" />
        </div>
      ) : null;

    return (
      <div className="flex h-full min-h-0 flex-col">
        {logoInContent}
        {showProgress ? (
          <div className="mb-3 sm:mb-4">
            <div className="flex items-center justify-between pb-1">
              <div className="text-foreground/60 text-xs font-medium">
                {clampedTotal > 0 ? `${clampedIndex + 1} / ${clampedTotal}` : ''}
              </div>
            </div>
            {/* progress bar */}
            <div
              className="h-1.5 w-full overflow-hidden rounded-full"
              style={{
                backgroundColor: 'color-mix(in oklab, var(--primary) 20%, var(--background) 80%)',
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
  }, [
    messages,
    logoUrl,
    assistantLogo,
    progress,
    businessLogoInContent,
    businessLogoUrl,
    businessLogoPlacement,
  ]);

  const { contentClassName: surfaceContentClassNameProp, ...surfaceRest } = surfaceProps ?? {};
  const mergedSurfaceContentClassName = cn(surfaceContentClassNameProp, surfaceContentClassName);

  // When rendering a separate business header above the surface, avoid fixing the surface to h-full.
  // Default the surface height to flex-1 with min-h-0 so the header + surface do not overflow the page.
  const headerShown = Boolean(!businessLogoInContent && businessLogoUrl);
  const resolvedSurfaceProps = {
    ...surfaceRest,
    heightClassName: surfaceRest.heightClassName ?? (headerShown ? 'min-h-0 flex-1' : undefined),
  } as typeof surfaceRest & { heightClassName?: string };

  return (
    <QuizThemeProvider theme={theme} className="h-full w-full">
      <div className="flex h-full w-full flex-col">
        {!businessLogoInContent && businessLogoUrl ? (
          <BusinessLogoHeader logoUrl={businessLogoUrl} placement={businessLogoPlacement} />
        ) : null}
        <QuizSurface
          {...resolvedSurfaceProps}
          showAeryWatermark={displayAeryLogo}
          contentClassName={mergedSurfaceContentClassName}
          content={surfaceContent}
        >
          {completionCta ? (
            <div className="flex-none px-1 py-2 sm:px-2">
              <button
                type="button"
                onClick={completionCta.onClick}
                disabled={completionCta.disabled}
                className="flex w-full items-center justify-between rounded-[var(--chat-radius-message)] border border-[var(--border)] bg-[color-mix(in_oklab,var(--background)_98%,white_2%)] px-4 py-3 text-[calc(0.95rem_*_var(--quiz-font-scale,1))] font-medium text-foreground transition-colors hover:bg-[color-mix(in_oklab,var(--primary)_14%,var(--background)_86%)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] disabled:opacity-60"
              >
                <span>{completionCta.label ?? 'See results'}</span>
                <ArrowRight className="ml-2 h-4 w-4" />
              </button>
            </div>
          ) : composer ? (
            <div className="flex-none">
              <QuestionComposer {...composer} />
            </div>
          ) : null}
          {footerSlot}
        </QuizSurface>
      </div>
    </QuizThemeProvider>
  );
}
