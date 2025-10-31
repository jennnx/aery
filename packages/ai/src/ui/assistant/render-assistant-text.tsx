import { AssistantMessage } from '@aery/quiz-ui/components/message';
import type { UIMessage, UIMessagePart, UITools } from 'ai';
import type { ReactNode } from 'react';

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
): message is UIMessage<{ first: boolean }, never, UITools> =>
  typeof message.metadata === 'object' &&
  message.metadata !== null &&
  'first' in message.metadata &&
  typeof message.metadata.first === 'boolean' &&
  message.metadata.first === true;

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

  // Note: XML-style prompt tags (like <objective>, <length>, etc.) are automatically
  // sanitized by rehype-sanitize in the Response component, which uses an allowlist
  // of valid HTML elements. Non-standard tags are removed before React renders them.

  return (
    <AssistantMessage
      key={`${message.id}-text-${index}`}
      messageContentClassName={options?.messageContentClassName}
      message={text}
      assistantLogoSrc={options?.assistantLogoSrc ?? '/aery_logo.webp'}
      avatarLayoutId={layoutId}
    />
  );
}
