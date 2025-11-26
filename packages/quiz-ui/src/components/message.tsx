import type { AssistantLogo, AssistantLogoDraft } from '@aery/types';
import {
  Message as MessageComponent,
  MessageContent,
} from '@aery/ui/components/ai-elements/message';
import { Response } from '@aery/ui/components/ai-elements/response';
import { cn } from '@aery/ui/lib/utils';
import { motion } from 'motion/react';
import { isValidElement, type ReactNode } from 'react';
import { AssistantAvatar } from '../lib/assistant-logo';

interface CommonMessageProps {
  message: ReactNode;
  messageClassName?: string;
  messageContentClassName?: string;
  assistantLogoSrc?: string;
  assistantLogoConfig?: AssistantLogo | AssistantLogoDraft;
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
      'justify-end [&_div]:max-w-[75ch] sm:[&_div]:max-w-[85ch]'
    )}
  >
    <MessageContent
      variant="contained"
      className={cn(
        'bg-muted/50 text-foreground shadow-none ring-1 ring-border/50',
        'rounded-2xl rounded-br-sm px-3.5 py-2.5 text-[0.95rem] leading-relaxed',
        'sm:px-5 sm:py-3.5 sm:text-[1.05rem]',
        messageContentClassName
      )}
    >
      {message}
    </MessageContent>
  </MessageComponent>
);

export const AssistantMessage: React.FC<CommonMessageProps & { avatarLayoutId?: string }> = ({
  message,
  messageClassName,
  messageContentClassName,
  assistantLogoSrc,
  assistantLogoConfig,
  avatarLayoutId,
}) => {
  const showAvatar = assistantLogoConfig?.type !== 'none' || Boolean(assistantLogoSrc);

  return (
    <MessageComponent
      from="assistant"
      className={cn(
        'items-start justify-start gap-3 px-2 sm:gap-5 sm:px-4',
        '[&_div]:max-w-[75ch] sm:[&_div]:max-w-[85ch]',
        messageClassName
      )}
    >
      {showAvatar ? (
        avatarLayoutId ? (
          <motion.div layoutId={avatarLayoutId}>
            <AssistantAvatar
              config={assistantLogoConfig}
              imageUrl={assistantLogoSrc}
              className="h-8 w-8 sm:h-10 sm:w-10"
            />
          </motion.div>
        ) : (
          <AssistantAvatar
            config={assistantLogoConfig}
            imageUrl={assistantLogoSrc}
            className="h-8 w-8 sm:h-10 sm:w-10"
          />
        )
      ) : null}
      <MessageContent
        className={cn(
          'w-full text-[0.95rem] leading-relaxed text-foreground/90 sm:text-[1.05rem]',
          '[&_div]:font-normal [&_p]:font-normal [&_span]:font-normal [&>*]:font-normal',
          'rounded-none',
          messageContentClassName
        )}
        variant="flat"
      >
        {typeof message === 'string' || typeof message === 'number' ? (
          <Response>{typeof message === 'number' ? message.toString() : message}</Response>
        ) : isValidElement(message) ? (
          message
        ) : (
          (message ?? null)
        )}
      </MessageContent>
    </MessageComponent>
  );
};
