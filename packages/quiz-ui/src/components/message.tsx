import {
  Message as MessageComponent,
  MessageContent,
} from '@aery/ui/components/ai-elements/message';
import { Response } from '@aery/ui/components/ai-elements/response';
import { cn } from '@aery/ui/lib/utils';
import { isValidElement, type ReactNode } from 'react';
import { motion } from 'motion/react';

interface CommonMessageProps {
  message: ReactNode;
  messageClassName?: string;
  messageContentClassName?: string;
  assistantLogoSrc?: string;
}

type UserMessageProps = CommonMessageProps;

export const UserMessage: React.FC<UserMessageProps> = ({
  message,
  messageClassName,
  messageContentClassName,
}) => (
  <MessageComponent
    from="user"
    className={cn(
      'px-2 sm:px-4',
      messageClassName,
      'justify-end [&_div]:max-w-[75ch]'
    )}
  >
    <MessageContent
      variant="contained"
      className={cn(
        'bg-[var(--chat-accent)] text-[var(--chat-accent-foreground)] shadow-sm',
        'rounded-md px-3 py-2 text-[0.95rem] leading-relaxed sm:px-3.5 sm:py-2.5',
        messageContentClassName
      )}
    >
      {message}
    </MessageContent>
  </MessageComponent>
);

export const AssistantMessage: React.FC<
  CommonMessageProps & { avatarLayoutId?: string }
> = ({
  message,
  messageClassName,
  messageContentClassName,
  assistantLogoSrc,
  avatarLayoutId,
}) => {
  const hasAvatar = Boolean(assistantLogoSrc);

  return (
    <MessageComponent
      from="assistant"
      className={cn(
        'items-start justify-start gap-3 px-2 sm:gap-3 sm:px-4',
        '[&_div]:max-w-[75ch]',
        messageClassName
      )}
    >
      {hasAvatar ? (
        avatarLayoutId ? (
          <motion.img
            alt=""
            src={assistantLogoSrc}
            className="h-9 w-auto drop-shadow-sm"
            aria-hidden="true"
            draggable="false"
            layoutId={avatarLayoutId}
          />
        ) : (
          <img
            alt=""
            src={assistantLogoSrc}
            className="h-9 w-auto drop-shadow-sm"
            aria-hidden="true"
            draggable="false"
          />
        )
      ) : null}
      <MessageContent
        className={cn(
          'bg-card w-full rounded-md border border-[var(--border)] px-3 py-2 text-[0.95rem] leading-relaxed shadow-sm',
          'sm:px-3.5 sm:py-2.5',
          '[&_div]:font-medium [&_p]:font-medium [&_span]:font-medium [&>*]:font-medium',
          messageContentClassName
        )}
        variant="flat"
      >
        {typeof message === 'string' || typeof message === 'number' ? (
          <Response>
            {typeof message === 'number' ? message.toString() : message}
          </Response>
        ) : isValidElement(message) ? (
          message
        ) : (
          (message ?? null)
        )}
      </MessageContent>
    </MessageComponent>
  );
};
