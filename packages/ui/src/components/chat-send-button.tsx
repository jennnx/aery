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
        className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-[var(--radius)] py-2 transition-all duration-200 hover:scale-105 disabled:hover:scale-100"
        disabled={Boolean(submitting || disabledProp)}
        onClick={props.onClick}
      >
        <Send aria-hidden="true" className="mr-1 h-4 w-4" />
        <span className="[font-size:calc(1rem_*_var(--quiz-font-scale,1))]">
          Send
        </span>
      </Button>
    );
  }
);

ChatSendButton.displayName = 'ChatSendButton';

export { ChatSendButton };
