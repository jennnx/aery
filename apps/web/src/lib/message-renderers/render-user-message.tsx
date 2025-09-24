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
  const parts = message.parts ?? [];
  if (message.role !== 'user') return null;
  if (parts.length === 0) return null;

  const content = parts.map(part => {
    switch (part.type) {
      case 'text': {
        const text = typeof part.text === 'string' ? part.text : '';
        return stripAssistantContext(text);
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

  return (
    <UserMessage
      message={content}
      messageClassName={options?.messageClassName}
      messageContentClassName={options?.messageContentClassName}
    />
  );
}
