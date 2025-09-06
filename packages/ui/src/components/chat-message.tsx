import * as React from 'react';
import { Sparkles } from 'lucide-react';
import { cn } from '../lib/utils';

export interface ChatMessageProps extends React.HTMLAttributes<HTMLDivElement> {
  variant: 'assistant' | 'user';
  /** Prefer children; `content` kept as a convenience fallback. */
  children?: React.ReactNode;
  content?: React.ReactNode;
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
    className="mr-3 mt-2 h-8 w-8 flex-shrink-0 rounded-full border border-border bg-accent/70 flex items-center justify-center"
  >
    <Sparkles className="h-4 w-4 text-accent-foreground" />
  </div>
);

/**
 * ChatMessage renders a single message bubble with variants for assistant and user.
 * It supports optional message images that appear beneath the bubble.
 */
const ChatMessage = React.forwardRef<HTMLDivElement, ChatMessageProps>(
  ({ variant, children, content, imageSrc, imageAlt, className, showAvatar = true, ...props }, ref) => {
    const isUser = variant === 'user';
    const body = children ?? content;
    return (
      <div
        ref={ref}
        data-variant={variant}
        aria-live={!isUser ? 'polite' : undefined}
        className={cn('animate-in fade-in duration-300 flex items-start', isUser ? 'justify-end' : 'justify-start', className)}
        {...props}
      >
        {!isUser && showAvatar && <AssistantAvatar />}
        <div
          className={cn(
            'max-w-[80%] rounded-2xl px-4 py-3',
            isUser ? 'ml-4 bg-primary text-primary-foreground' : 'mr-4 bg-secondary text-secondary-foreground'
          )}
        >
          <div className="text-sm leading-relaxed" dir="auto">
            {body}
          </div>
          {imageSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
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

