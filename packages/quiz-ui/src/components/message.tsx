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
}) => {
  // User message: no avatar
  return (
    <MessageComponent
      from="user"
      className={cn('justify-end', messageClassName)}
    >
      <MessageContent className={messageContentClassName}>
        {message}
      </MessageContent>
    </MessageComponent>
  );
};

export const AssistantMessage: React.FC<
  CommonMessageProps & { avatarLayoutId?: string }
> = ({
  message,
  messageClassName,
  messageContentClassName,
  assistantLogoSrc,
  avatarLayoutId,
}) => {
  // Assistant message: show avatar
  const avatarProps = {
    alt: 'cat-avatar',
    src: assistantLogoSrc ?? '/aery_logo.webp',
    className: 'h-8 w-auto',
    'aria-hidden': 'true' as const,
    draggable: 'false' as const,
  };

  return (
    <MessageComponent
      from="assistant"
      className={cn(messageClassName, 'items-start justify-start gap-4')}
    >
      {avatarLayoutId ? (
        <motion.img {...avatarProps} layoutId={avatarLayoutId} />
      ) : (
        <img {...avatarProps} />
      )}
      <MessageContent className={cn(messageContentClassName)} variant="flat">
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
