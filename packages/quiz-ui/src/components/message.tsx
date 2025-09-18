import {
  MessageAvatar,
  Message as MessageComponent,
  MessageContent,
} from '@aery/ui/components/chat-message-new';
import { TextAnimate } from '@aery/ui/components/text-animate';
import { cn } from '@aery/ui/lib/utils';
import type { ReactNode } from 'react';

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
    <MessageComponent className={cn('justify-end', messageClassName)}>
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
      className={cn('flex items-center justify-start', messageClassName)}
    >
      <MessageAvatar src={''} alt="Assistant" fallback="AI" />
      <MessageContent className={cn('bg-transparent', messageContentClassName)}>
        {typeof message === 'string' ? (
          <TextAnimate animation="blurIn" by="text">
            {message}
          </TextAnimate>
        ) : (
          message
        )}
      </MessageContent>
    </MessageComponent>
  );
};
