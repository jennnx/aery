import * as React from 'react';
import { Send } from 'lucide-react';
import { Button, type ButtonProps } from './button';

export interface ChatSendButtonProps extends Omit<ButtonProps, 'children'> {
  submitting?: boolean;
}

const ChatSendButton = React.forwardRef<HTMLButtonElement, ChatSendButtonProps>(
  ({ submitting, disabled: disabledProp, ...props }, ref) => {
    return (
      <Button
        ref={ref}
        size="icon"
        className="text-foreground h-9 w-9 rounded-full border border-[var(--border)] bg-[color-mix(in_oklab,var(--chat-accent)_8%,var(--background)_92%)] shadow-[0_1px_0_rgba(15,23,42,0.04)] transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--chat-accent)_14%,var(--background)_86%)] disabled:opacity-60"
        disabled={Boolean(submitting || disabledProp)}
        onClick={props.onClick}
        aria-label="Send"
      >
        <Send aria-hidden="true" className="h-4 w-4" />
      </Button>
    );
  }
);

ChatSendButton.displayName = 'ChatSendButton';

export { ChatSendButton };
