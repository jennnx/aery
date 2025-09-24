import type { ReactNode } from 'react';
import type { NewQuizIdeaMessage } from '../../../hooks/use-create-new-quiz-idea-chat';
import { AssistantMessage } from '@aery/quiz-ui/components/message';

export type AssistantTextRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
};

/**
 * Render assistant message containing plain text only.
 */
export function renderAssistantTextPart(
  message: NewQuizIdeaMessage,
  part: NewQuizIdeaMessage['parts'][number],
  index: number,
  options?: AssistantTextRenderOptions
): ReactNode {
  if (message.role !== 'assistant') return null;
  if (part.type !== 'text') return null;
  const text = typeof part.text === 'string' ? part.text : '';
  if (!text) return null;
  return (
    <AssistantMessage
      key={`${message.id}-text-${index}`}
      messageContentClassName={options?.messageContentClassName ?? 'mt-1'}
      message={text}
      assistantLogoSrc={options?.assistantLogoSrc ?? '/aery_logo.webp'}
    />
  );
}
