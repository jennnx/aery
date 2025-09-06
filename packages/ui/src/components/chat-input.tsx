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
          'placeholder:text-muted-foreground',
          condensed
            ? 'h-12 rounded-2xl px-4 text-base'
            : 'h-14 rounded-2xl px-5 text-base',
          className
        )}
        {...props}
      />
    );
  }
);

ChatInput.displayName = 'ChatInput';

export { ChatInput };
