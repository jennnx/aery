import { UserMessage } from '@aery/quiz-ui/components/message';
import type { UIMessage, UIMessagePart, UITools } from 'ai';
import type { ReactNode } from 'react';

export type UserMessageRenderOptions = {
  messageClassName?: string;
  messageContentClassName?: string;
  userMessageContentClassName?: string;
};

export function renderUserMessage<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
  options?: UserMessageRenderOptions
): ReactNode {
  if (message.role !== 'user') return null;
  const parts = message.parts ?? [];
  if (parts.length === 0) return null;

  const nodes = parts.map((part: UIMessagePart<never, TOOLS>, index) => {
    switch (part.type) {
      case 'text': {
        const text =
          'text' in part &&
          typeof (part as { text?: unknown }).text === 'string'
            ? (part as { text: string }).text
            : '';
        if (!text) return null;
        return (
          <UserMessage
            key={`${message.id}-text-${index}`}
            message={text}
            messageClassName={options?.messageClassName}
            messageContentClassName={
              options?.userMessageContentClassName ??
              options?.messageContentClassName
            }
          />
        );
      }
      default: {
        return null;
      }
    }
  });

  return <>{nodes}</>;
}
