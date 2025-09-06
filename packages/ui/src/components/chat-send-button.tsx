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
        aria-label="Send"
        {...props}
        disabled={Boolean(submitting || disabledProp)}
      >
        <Send className="h-4 w-4" />
      </Button>
    );
  }
);

ChatSendButton.displayName = 'ChatSendButton';

export { ChatSendButton };

