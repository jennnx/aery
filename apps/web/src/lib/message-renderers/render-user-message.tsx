import type { ReactNode } from 'react';
import type { AeryUIMessage } from '@aery/types/ai';
import { UserMessage } from '@aery/quiz-ui/components/message';

import { stripAssistantContext } from '@/hooks/chat-context';

export type UserMessageRenderOptions = {
  messageClassName?: string;
  messageContentClassName?: string;
};

/**
 * Render a user-authored message as a full UI block.
 * Supports text parts; stubs for other types.
 */
export function renderUserMessage(
  message: AeryUIMessage,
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
            message={stripAssistantContext(text)}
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
