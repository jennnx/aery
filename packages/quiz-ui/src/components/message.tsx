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
}) => {
  // Assistant message: show avatar
  return (
    <MessageComponent
      from="assistant"
      className={cn(messageClassName, 'items-baseline gap-4')}
    >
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
      <img alt="Aery" src="/aery_logo.webp" className="h-8 w-auto" />
    </MessageComponent>
  );
};
