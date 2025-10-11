import { UserMessage } from '@aery/quiz-ui/components/message';
import type { UIMessage, UIMessagePart, UITools } from 'ai';
import type { ReactNode } from 'react';

export type UserMessageRenderOptions = {
  messageClassName?: string;
  messageContentClassName?: string;
  userMessageContentClassName?: string;
};

/**
 * Strip injected system context from user messages.
 * Backend injects context wrapped in <system_context>...</system_context> tags.
 * We don't want to display this to the user - it's internal LLM context.
 */
function stripSystemContext(text: string): string {
  // Remove everything from <system_context> to </system_context>, including the tags
  return text.replace(/<system_context>[\s\S]*?<\/system_context>\s*/g, '').trim();
}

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
        const rawText =
          'text' in part && typeof (part as { text?: unknown }).text === 'string'
            ? (part as { text: string }).text
            : '';
        if (!rawText) return null;

        // Strip out injected system context before displaying
        const text = stripSystemContext(rawText);
        if (!text) return null;

        return (
          <UserMessage
            key={`${message.id}-text-${index}`}
            message={text}
            messageClassName={options?.messageClassName}
            messageContentClassName={
              options?.userMessageContentClassName ?? options?.messageContentClassName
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
