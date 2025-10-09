import * as React from 'react';
import { cn } from '../lib/utils';
import { Input } from './input.tsx';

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
          'placeholder:text-muted-foreground text-foreground',
          // Subtle surface using theme variables with gentle contrast
          'border-[var(--border)] bg-[color-mix(in_oklab,var(--background)_96%,white_4%)]',
          // Softer, less boxy radius tuned by theme
          'rounded-[var(--radius-xl)]',
          // Comfortable but compact density
          '[font-size:calc(1rem_*_var(--quiz-font-scale,1))] placeholder:[font-size:calc(1rem_*_var(--quiz-font-scale,1))]',
          condensed ? 'px-2.5 py-1' : 'px-3 py-2',
          // Focus treatment with minimal footprint
          'focus-visible:ring-offset-background transition-colors duration-150 focus-visible:ring-1 focus-visible:ring-[var(--chat-ring)] focus-visible:ring-offset-0 focus-visible:outline-none',
          // Light inner line for crispness on light themes
          'shadow-[inset_0_1px_0_rgba(15,23,42,0.04)]',
          className
        )}
        {...props}
      />
    );
  }
);

ChatInput.displayName = 'ChatInput';

export { ChatInput };
