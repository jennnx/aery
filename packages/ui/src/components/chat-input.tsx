import * as React from 'react';
import { Input } from './input';
import { cn } from '../lib/utils';

export interface ChatInputProps extends React.ComponentProps<typeof Input> {
  /** Shows a rounded container suitable for being placed next to a send button */
  condensed?: boolean;
}

const ChatInput = React.forwardRef<HTMLInputElement, ChatInputProps>(
  ({ className, condensed = true, ...props }, ref) => {
    return (
      <Input
        ref={ref}
        className={cn(
          'placeholder:text-muted-foreground text-foreground bg-background border-[var(--border)]',
          'rounded-md',
          '[font-size:calc(1rem_*_var(--quiz-font-scale,1))] placeholder:[font-size:calc(1rem_*_var(--quiz-font-scale,1))]',
          condensed ? 'px-3 py-2' : 'px-3.5 py-2.5',
          'focus-visible:ring-offset-background transition-all duration-150 focus-visible:ring-1 focus-visible:ring-[var(--chat-ring)] focus-visible:ring-offset-0 focus-visible:outline-none',
          className
        )}
        {...props}
      />
    );
  }
);

ChatInput.displayName = 'ChatInput';

export { ChatInput };
