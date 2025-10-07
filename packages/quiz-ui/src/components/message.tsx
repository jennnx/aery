import {
  Message as MessageComponent,
  MessageContent,
} from '@aery/ui/components/ai-elements/message';
import { Response } from '@aery/ui/components/ai-elements/response';
import { cn } from '@aery/ui/lib/utils';
import { isValidElement, type ReactNode } from 'react';
import { motion } from 'motion/react';
import type { AssistantLogo } from '@aery/types';
import { AssistantAvatar } from '../lib/assistant-logo';

interface CommonMessageProps {
  message: ReactNode;
  messageClassName?: string;
  messageContentClassName?: string;
  assistantLogoSrc?: string;
  assistantLogoConfig?: AssistantLogo;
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
  assistantLogoConfig,
  avatarLayoutId,
}) => {
  const showAvatar =
    assistantLogoConfig?.type !== 'none' || Boolean(assistantLogoSrc);

  return (
    <MessageComponent
      from="assistant"
      className={cn(
        'items-start justify-start gap-3 px-2 sm:gap-3 sm:px-4',
        '[&_div]:max-w-[75ch]',
        messageClassName
      )}
    >
      {showAvatar ? (
        avatarLayoutId ? (
          <motion.div layoutId={avatarLayoutId}>
            <AssistantAvatar
              config={assistantLogoConfig}
              imageUrl={assistantLogoSrc}
            />
          </motion.div>
        ) : (
          <AssistantAvatar
            config={assistantLogoConfig}
            imageUrl={assistantLogoSrc}
          />
        )
      ) : null}
      <MessageContent
        className={cn(
          'w-full text-[0.95rem] leading-relaxed',
          '[&_div]:font-medium [&_p]:font-medium [&_span]:font-medium [&>*]:font-medium',
          'rounded-none',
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
