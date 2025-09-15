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
          // Placeholder and text colors from our CSS variables
          'placeholder:text-muted-foreground text-foreground bg-background border-border',
          // Shape and spacing (rounded-full pill)
          'rounded-[var(--radius)]',
          // Normalize to base for now (placeholder matches base as requested)
          '[font-size:calc(1rem_*_var(--quiz-font-scale,1))] placeholder:[font-size:calc(1rem_*_var(--quiz-font-scale,1))]',
          condensed ? 'px-6 py-4' : 'px-7 py-5',
          // Smooth focus visuals using ring variables (no hard-coded colors)
          'focus-visible:ring-ring focus-visible:ring-offset-background transition-all duration-200 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
          className
        )}
        {...props}
      />
    );
  }
);

ChatInput.displayName = 'ChatInput';

export { ChatInput };
