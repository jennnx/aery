import type { QuizTheme } from '@aery/types';
import {
  Conversation,
  ConversationContent,
  type ConversationProps,
} from '@aery/ui/components/ai-elements/conversation';
import { cn } from '@aery/ui/lib/utils';
import { type ReactNode, useRef } from 'react';
import { AERY_LOGO_SRC } from '../assets/aery-logo';
import { useSpacerHeight } from '../lib/use-spacer-height';
import { QuizThemeProvider } from './quiz-theme-provider';

// ============================================
// Quiz - Root container with theme
// ============================================

export interface QuizProps {
  theme: QuizTheme;
  className?: string;
  contentClassName?: string;
  children: ReactNode;
}

/**
 * Quiz - Root container that provides theme and flex layout
 *
 * Usage:
 * ```tsx
 * <Quiz theme={theme} className="h-screen">
 *   <QuizHeader>...</QuizHeader>
 *   <QuizContent>...</QuizContent>
 *   <QuizFooter>...</QuizFooter>
 * </Quiz>
 * ```
 */
export function Quiz({ theme, className, contentClassName, children }: QuizProps) {
  return (
    <QuizThemeProvider theme={theme} className={className}>
      <div className={cn('flex w-full flex-col bg-background @container', contentClassName)}>
        {children}
      </div>
    </QuizThemeProvider>
  );
}

// ============================================
// QuizHeader - Full-width header section
// ============================================

export interface QuizHeaderProps {
  children?: ReactNode;
  className?: string;
}

/**
 * QuizHeader - Full-width header section (optional)
 *
 * Renders at the top of the quiz, takes full width without constraints.
 * Use for business logos, branding, or any full-width header content.
 *
 * Usage:
 * ```tsx
 * <QuizHeader>
 *   <BusinessLogoHeader logoUrl={url} placement="top-left" />
 * </QuizHeader>
 * ```
 */
export function QuizHeader({ children, className }: QuizHeaderProps) {
  if (!children) return null;

  return <div className={cn('w-full', className)}>{children}</div>;
}

// ============================================
// QuizContent - Constrained-width content area
// ============================================

export interface QuizContentProps {
  children: ReactNode;
  className?: string;
}

/**
 * QuizContent - Constrained-width content area with flex layout
 *
 * Provides a centered, max-width container for quiz content.
 * Uses flex-1 to take all available vertical space.
 * Children should include: progress, messages, composer, etc.
 *
 * Usage:
 * ```tsx
 * <QuizContent>
 *   <div>Progress bar</div>
 *   <QuizMessages>...</QuizMessages>
 *   <QuestionComposer />
 * </QuizContent>
 * ```
 */
export function QuizContent({ children, className }: QuizContentProps) {
  return (
    <div
      className={cn(
        'flex flex-col min-h-0 flex-1 max-w-2xl px-2 sm:px-8 gap-1 mx-auto w-full',
        className
      )}
    >
      {children}
    </div>
  );
}

// ============================================
// QuizMessages - Scrollable messages container
// ============================================

export interface QuizMessagesProps {
  children: ReactNode;
  className?: string;
  disableMobileSpacer?: boolean;
}

/**
 * QuizMessages - Scrollable messages container with stick-to-bottom behavior
 *
 * Wraps messages in a Conversation component that:
 * - Scrolls when content overflows
 * - Sticks to bottom when new messages arrive
 * - Uses flex-1 to take all available space
 *
 * Usage:
 * ```tsx
 * <QuizMessages>
 *   <AssistantMessage>Question prompt</AssistantMessage>
 *   <UserMessage>User answer</UserMessage>
 * </QuizMessages>
 * ```
 */
export function QuizMessages({ children, className, disableMobileSpacer }: QuizMessagesProps) {
  const contextRef: ConversationProps['contextRef'] = useRef(null);

  const spacerHeightRaw = useSpacerHeight(
    contextRef.current?.scrollRef,
    contextRef.current?.contentRef,
    [children]
  );
  const spacerHeight = disableMobileSpacer ? 0 : spacerHeightRaw;

  return (
    <Conversation
      contextRef={contextRef}
      className={cn('min-h-0 flex-1 scrollbar-hide', className)}
      style={
        {
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        } as React.CSSProperties
      }
    >
      <ConversationContent className="flex flex-col gap-4 px-0 pt-2 sm:gap-6 sm:pt-0">
        {children}
        {spacerHeight > 0 && <div style={{ height: spacerHeight }} aria-hidden="true" />}
      </ConversationContent>
    </Conversation>
  );
}

// ============================================
// QuizProgress - Progress indicator
// ============================================

export interface QuizProgressProps {
  current: number;
  total: number;
  className?: string;
}

/**
 * QuizProgress - Progress indicator showing current position in quiz
 *
 * Displays "X / Y" text and a progress bar.
 *
 * Usage:
 * ```tsx
 * <QuizProgress current={3} total={10} />
 * ```
 */
export function QuizProgress({ current, total, className }: QuizProgressProps) {
  const percentage = total > 0 ? (current / total) * 100 : 0;
  const clampedPercentage = Math.max(0, Math.min(100, percentage));

  return (
    <div className={cn('bg-background sm:mb-3 sm:bg-transparent', className)}>
      <div
        className="h-1 w-full overflow-hidden rounded-none sm:h-1.5 sm:rounded-full"
        style={{
          backgroundColor: 'color-mix(in oklab, var(--primary) 20%, var(--background) 80%)',
        }}
      >
        <div
          className="h-full"
          style={{
            width: `${clampedPercentage}%`,
            backgroundColor: 'var(--primary)',
            transition: 'width 160ms ease-out',
          }}
        />
      </div>
      <div className="hidden items-center justify-between pb-1 pt-1 sm:flex">
        <div className="text-foreground/60 text-xs font-medium">
          {total > 0 ? `${current} / ${total}` : ''}
        </div>
      </div>
    </div>
  );
}

// ============================================
// QuizFooter - Full-width footer section
// ============================================

export interface QuizFooterProps {
  children?: ReactNode;
  className?: string;
}

/**
 * QuizFooter - Full-width footer section (optional)
 *
 * Renders at the bottom of the quiz, takes full width without constraints.
 * Use for Aery badge, alerts, disclaimers, or any full-width footer content.
 *
 * Usage:
 * ```tsx
 * <QuizFooter>
 *   <QuizAeryBadge />
 *   <Alert>Preview mode</Alert>
 * </QuizFooter>
 * ```
 */
export function QuizFooter({ children, className }: QuizFooterProps) {
  if (!children) return null;

  return <div className={cn('w-full', className)}>{children}</div>;
}

// ============================================
// QuizAeryBadge - "Made with Aery" badge
// ============================================

export interface QuizAeryBadgeProps {
  className?: string;
}

/**
 * QuizAeryBadge - "Made with Aery" attribution badge
 *
 * Renders a centered link to tryaery.com with the Aery logo.
 * Typically used in QuizFooter.
 *
 * Usage:
 * ```tsx
 * <QuizFooter>
 *   <QuizAeryBadge />
 * </QuizFooter>
 * ```
 */
export function QuizAeryBadge({ className }: QuizAeryBadgeProps) {
  return (
    <div
      className={cn(
        'flex flex-shrink-0 justify-center border-t border-white/20 px-4 pb-6 pt-4 sm:px-8',
        className
      )}
    >
      <a
        href="https://tryaery.com"
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/80 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-[0_6px_24px_rgba(15,23,42,0.08)] backdrop-blur transition-colors hover:text-slate-700"
      >
        <span>Made with Aery</span>
        <img src={AERY_LOGO_SRC} alt="Aery logo" className="h-4 w-4" loading="lazy" />
      </a>
    </div>
  );
}
