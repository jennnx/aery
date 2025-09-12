import * as React from 'react';
import { Sparkles } from 'lucide-react';
import { cn } from '../lib/utils';

export interface ChatMessageProps extends React.HTMLAttributes<HTMLDivElement> {
  variant: 'assistant' | 'user';
  /** Prefer children; `content` kept as a convenience fallback. */
  children?: React.ReactNode;
  content?: string;
  /** Optional image URL to render under the message bubble */
  imageSrc?: string;
  /** Alt text for the optional image (use empty string if decorative) */
  imageAlt?: string;
  /** When true, shows the avatar for the assistant role */
  showAvatar?: boolean;
}

const AssistantAvatar = () => (
  <div
    aria-hidden="true"
    className="border-border bg-accent/70 mt-2 mr-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border"
  >
    <Sparkles className="text-accent-foreground h-4 w-4" />
  </div>
);

/**
 * ChatMessage renders a single message bubble with variants for assistant and user.
 * It supports optional message images that appear beneath the bubble.
 */
const ChatMessage = React.forwardRef<HTMLDivElement, ChatMessageProps>(
  (
    {
      variant,
      children,
      content,
      imageSrc,
      imageAlt,
      className,
      showAvatar = true,
      ...props
    },
    ref
  ) => {
    const isUser = variant === 'user';
    const body = children ?? content;
    return (
      <div
        ref={ref}
        data-variant={variant}
        aria-live={!isUser ? 'polite' : undefined}
        className={cn(
          'animate-in fade-in flex items-start duration-300',
          isUser ? 'justify-end' : 'justify-start',
          className
        )}
        {...props}
      >
        {!isUser && showAvatar && <AssistantAvatar />}
        <div
          className={cn(
            'max-w-[80%] rounded-xl px-4 py-3',
            isUser
              ? 'bg-primary text-primary-foreground ml-4'
              : 'bg-card text-card-foreground ring-border mr-4 ring-1'
          )}
        >
          <div
            className="text-sm leading-relaxed"
            style={{ fontSize: 'calc(0.875rem * var(--quiz-font-scale, 1))' }}
            dir="auto"
          >
            {body}
          </div>
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={typeof imageAlt === 'string' ? imageAlt : ''}
              loading="lazy"
              decoding="async"
              className="mt-3 h-auto max-w-full rounded-lg"
            />
          ) : null}
        </div>
      </div>
    );
  }
);

ChatMessage.displayName = 'ChatMessage';

export { ChatMessage };
