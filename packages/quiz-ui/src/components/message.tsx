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
      'justify-end [&_div]:max-w-[min(90%,32rem)]'
    )}
  >
    <MessageContent
      variant="contained"
      className={cn(
        'bg-primary text-primary-foreground shadow-primary/20 rounded-2xl shadow-lg',
        'px-4 py-3 text-[0.95rem] leading-relaxed sm:px-5 sm:py-3.5',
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
  const avatarProps = {
    alt: 'Assistant avatar',
    src: assistantLogoSrc ?? '/aery_logo.webp',
    className: 'h-9 w-auto drop-shadow-sm',
    'aria-hidden': 'true' as const,
    draggable: 'false' as const,
  };

  return (
    <MessageComponent
      from="assistant"
      className={cn(
        'items-start justify-start gap-3 px-2 sm:gap-4 sm:px-4',
        '[&_div]:max-w-[min(95%,38rem)]',
        messageClassName
      )}
    >
      {avatarLayoutId ? (
        <motion.img {...avatarProps} layoutId={avatarLayoutId} />
      ) : (
        <img {...avatarProps} />
      )}
      <MessageContent
        className={cn(
          'border-border/40 bg-card/80 w-full rounded-3xl border px-4 py-3 text-[0.95rem] leading-relaxed shadow-sm backdrop-blur',
          'sm:px-5 sm:py-4',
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
