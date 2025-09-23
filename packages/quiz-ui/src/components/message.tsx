import {
  Message as MessageComponent,
  MessageContent,
} from '@aery/ui/components/ai-elements/message';
import { Response } from '@aery/ui/components/ai-elements/response';
import { cn } from '@aery/ui/lib/utils';
import { isValidElement, type ReactNode } from 'react';

interface CommonMessageProps {
  message: ReactNode;
  messageClassName?: string;
  messageContentClassName?: string;
  assistantLogoSrc?: string;
}

interface UserMessageProps extends CommonMessageProps {
  userName: string;
}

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

export const AssistantMessage: React.FC<CommonMessageProps> = ({
  message,
  messageClassName,
  messageContentClassName,
  assistantLogoSrc,
}) => {
  // Assistant message: show avatar
  return (
    <MessageComponent
      from="assistant"
      className={cn(messageClassName, 'items-baseline justify-start gap-4')}
    >
      <img
        alt=""
        src={assistantLogoSrc ?? '/aery_logo.webp'}
        className="h-8 w-auto"
        loading="lazy"
        decoding="async"
        aria-hidden="true"
        draggable="false"
      />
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
