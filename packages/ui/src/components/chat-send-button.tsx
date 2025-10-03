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
        size="sm"
        className="rounded-md border border-[var(--border)] bg-[var(--chat-accent)] px-3 py-2 text-[var(--chat-accent-foreground)] shadow-sm transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--chat-accent)_96%,black_4%)] disabled:opacity-60"
        disabled={Boolean(submitting || disabledProp)}
        onClick={props.onClick}
      >
        <Send aria-hidden="true" className="h-4 w-4" />
      </Button>
    );
  }
);

ChatSendButton.displayName = 'ChatSendButton';

export { ChatSendButton };
