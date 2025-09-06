import * as React from 'react';
import { Sparkles } from 'lucide-react';
import { cn } from '../lib/utils';

export interface ChatThinkingProps extends React.HTMLAttributes<HTMLDivElement> {}

const ChatThinking = React.forwardRef<HTMLDivElement, ChatThinkingProps>(
  ({ className, ...rest }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('flex items-start justify-start animate-in fade-in duration-300', className)}
        role="status"
        aria-live="polite"
        aria-label="Thinking"
        {...rest}
      >
        <div className="mr-3 mt-2 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-border bg-accent">
          <Sparkles className="h-4 w-4 text-accent-foreground" />
        </div>
        <div className="flex items-center gap-1 rounded-2xl bg-secondary px-4 py-3 text-secondary-foreground">
          <span className="h-2 w-2 animate-bounce rounded-full bg-secondary-foreground/70 [animation-delay:0ms]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-secondary-foreground/70 [animation-delay:120ms]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-secondary-foreground/70 [animation-delay:240ms]" />
        </div>
      </div>
    );
  }
);

ChatThinking.displayName = 'ChatThinking';

export { ChatThinking };

