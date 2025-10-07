import * as React from 'react';
import { ArrowRight, Send } from 'lucide-react';
import { Button, type ButtonProps } from './button';

export interface ChatSendButtonProps extends ButtonProps {
  submitting?: boolean;
  label?: string; // If provided, renders text label instead of icon-only
  icon?: 'send' | 'arrow' | 'none';
}

const ChatSendButton = React.forwardRef<HTMLButtonElement, ChatSendButtonProps>(
  (
    {
      submitting,
      disabled: disabledProp,
      label,
      icon = 'arrow',
      className,
      size,
      variant,
      ...props
    },
    ref
  ) => {
    const isIconOnly = !label && icon !== 'none';
    const Icon = icon === 'send' ? Send : ArrowRight;
    return (
      <Button
        ref={ref}
        // Use primary theme colors and respect radius tokens
        variant={variant ?? 'default'}
        size={size ?? (isIconOnly ? 'icon' : 'default')}
        className={
          isIconOnly
            ? // Icon-only: compact but still respect chat radius
              `rounded-[var(--chat-radius-message)] ${className ?? ''}`
            : // Labeled: default sizing, respect chat radius
              `rounded-[var(--chat-radius-message)] ${className ?? ''}`
        }
        disabled={Boolean(submitting || disabledProp)}
        aria-label={label ?? 'Next'}
        {...props}
      >
        {icon !== 'none' ? (
          <Icon aria-hidden="true" className={label ? '' : 'h-4 w-4'} />
        ) : null}
        {label ? <span>{label}</span> : null}
      </Button>
    );
  }
);

ChatSendButton.displayName = 'ChatSendButton';

export { ChatSendButton };
