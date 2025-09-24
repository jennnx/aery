import type { ReactNode } from 'react';
import type { NewQuizIdeaMessage } from '../../hooks/use-create-new-quiz-idea-chat';
import { UserMessage } from '@aery/quiz-ui/components/message';

export type UserMessageRenderOptions = {
  messageClassName?: string;
  messageContentClassName?: string;
};

/**
 * Render a user-authored message as a full UI block.
 * Supports text parts; stubs for other types.
 */
export function renderUserMessage(
  message: NewQuizIdeaMessage,
  options?: UserMessageRenderOptions
): ReactNode {
  if (message.role !== 'user') return null;
  const parts = message.parts ?? [];
  if (parts.length === 0) return null;

  const nodes = parts.map((part, index) => {
    switch (part.type) {
      case 'text': {
        const text = typeof part.text === 'string' ? part.text : '';
        if (!text) return null;
        return (
          <UserMessage
            key={`${message.id}-text-${index}`}
            message={text}
            messageClassName={options?.messageClassName}
            messageContentClassName={options?.messageContentClassName}
          />
        );
      }
      case 'file': {
        throw new Error('User file parts are unimplemented');
      }
      case 'source-document':
      case 'source-url': {
        throw new Error('User image/source parts are unimplemented');
      }
      default: {
        return null;
      }
    }
  });

  return <>{nodes}</>;
}
