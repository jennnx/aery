import type { ReactNode } from 'react';
import type { UIMessage, UITools, UIMessagePart } from 'ai';
import { AssistantMessage } from '@aery/quiz-ui/components/message';

export type AssistantTextRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
};

export function renderAssistantTextPart<TOOLS extends UITools>(
  message: UIMessage<never, never, TOOLS>,
  part: UIMessagePart<never, TOOLS>,
  index: number,
  options?: AssistantTextRenderOptions
): ReactNode {
  if (message.role !== 'assistant') return null;
  if (part.type !== 'text') return null;
  const text =
    'text' in part && typeof (part as { text?: unknown }).text === 'string'
      ? (part as { text: string }).text
      : '';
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
