import type { AeryUIMessage } from '@aery/types/ai';
import type { ReactNode } from 'react';

import { stripAssistantContext } from '@/hooks/chat-context';

/**
 * Central message renderer that turns an `AeryUIMessage` into a ReactNode.
 *
 * Strategy: map over `message.parts` and render each part to a ReactNode.
 * Start with text parts; throw for unsupported parts so we catch them during dev.
 */
export function renderMessageContent(message: AeryUIMessage): ReactNode {
  const parts = message.parts ?? [];
  if (parts.length === 0) return null;

  return parts.map(part => {
    switch (part.type) {
      case 'text': {
        const text = typeof part.text === 'string' ? part.text : '';
        return message.role === 'user' ? stripAssistantContext(text) : text;
      }
      case 'file': {
        throw new Error('File parts are unimplemented');
      }
      case 'source-document':
      case 'source-url': {
        throw new Error('Image/source parts are unimplemented');
      }
      default: {
        // Unknown/unsupported part type — render nothing for now.
        return null;
      }
    }
  });
}
