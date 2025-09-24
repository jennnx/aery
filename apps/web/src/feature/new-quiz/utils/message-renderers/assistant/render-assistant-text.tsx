import type { ReactNode } from 'react';
import type { AeryUIMessage } from '@aery/types/ai';
import { AssistantMessage } from '@aery/quiz-ui/components/message';

export type AssistantTextRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
};

/**
 * Render assistant message containing plain text only.
 */
export function renderAssistantText(
  message: AeryUIMessage,
  options?: AssistantTextRenderOptions
): ReactNode {
  if (message.role !== 'assistant') return null;
  const parts = message.parts ?? [];
  if (parts.length === 0) return null;

  const content = parts.map(part => {
    switch (part.type) {
      case 'text': {
        const text = typeof part.text === 'string' ? part.text : '';
        return text;
      }
      case 'file': {
        throw new Error('Assistant file parts are unimplemented');
      }
      case 'source-document':
      case 'source-url': {
        throw new Error('Assistant image/source parts are unimplemented');
      }
      default: {
        return null;
      }
    }
  });

  return (
    <AssistantMessage
      messageContentClassName={options?.messageContentClassName ?? 'mt-1'}
      message={content}
      assistantLogoSrc={options?.assistantLogoSrc ?? '/aery_logo.webp'}
    />
  );
}
