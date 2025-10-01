import type { ReactNode } from 'react';
import type { UIMessage, UITools, UIMessagePart } from 'ai';
import { AssistantMessage } from '@aery/quiz-ui/components/message';

export type AssistantTextRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
};

const getAssistantTextPart = (part: UIMessagePart<never, UITools>) => {
  if (part.type !== 'text') return null;
  return 'text' in part && typeof (part as { text?: unknown }).text === 'string'
    ? (part as { text: string }).text
    : '';
};

const hasFirstMetadata = (
  message: UIMessage<unknown, never, UITools>
): message is UIMessage<{ first: boolean }, never, UITools> => {
  return (
    typeof message.metadata === 'object' &&
    message.metadata !== null &&
    'first' in message.metadata &&
    typeof message.metadata.first === 'boolean' &&
    message.metadata.first === true
  );
};

export function renderAssistantTextPart<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
  part: UIMessagePart<never, TOOLS>,
  index: number,
  options?: AssistantTextRenderOptions
): ReactNode {
  if (message.role !== 'assistant') return null;
  const text = getAssistantTextPart(part);
  if (!text) return null;

  // Special case: onboarding logo transition
  const layoutId = hasFirstMetadata(message) ? 'onboarding-cat' : undefined;

  return (
    <AssistantMessage
      key={`${message.id}-text-${index}`}
      messageContentClassName={options?.messageContentClassName ?? 'mt-1'}
      message={text}
      assistantLogoSrc={options?.assistantLogoSrc ?? '/aery_logo.webp'}
      avatarLayoutId={layoutId}
    />
  );
}
