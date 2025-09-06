import * as React from 'react';
import { Sparkles } from 'lucide-react';
import { cn } from '../lib/utils';

export type ChatThinkingProps = React.HTMLAttributes<HTMLDivElement>;

const ChatThinking = React.forwardRef<HTMLDivElement, ChatThinkingProps>(
  ({ className, ...rest }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'animate-in fade-in flex items-start justify-start duration-300',
          className
        )}
        role="status"
        aria-live="polite"
        aria-label="Thinking"
        {...rest}
      >
        <div className="border-border bg-accent mt-2 mr-3 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border">
          <Sparkles className="text-accent-foreground h-4 w-4" />
        </div>
        <div className="bg-secondary text-secondary-foreground flex items-center gap-1 rounded-2xl px-4 py-3">
          <span className="bg-secondary-foreground/70 h-2 w-2 animate-bounce rounded-full [animation-delay:0ms]" />
          <span className="bg-secondary-foreground/70 h-2 w-2 animate-bounce rounded-full [animation-delay:120ms]" />
          <span className="bg-secondary-foreground/70 h-2 w-2 animate-bounce rounded-full [animation-delay:240ms]" />
        </div>
      </div>
    );
  }
);

ChatThinking.displayName = 'ChatThinking';

export { ChatThinking };
