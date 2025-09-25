import type { ReactNode } from 'react';
import type { NewQuizIdeaMessage } from '../../hooks/use-create-new-quiz-idea-chat';
import { renderUserMessage, type UserMessageRenderOptions } from '@aery/ai/ui';
import {
  renderAssistantMessage,
  type AssistantTextRenderOptions,
} from '@aery/ai/ui';
import type { AssistantMultipleChoiceRenderOptions } from '@aery/ai/ui';

/**
 * Entry point message renderer that delegates by role.
 */
export function renderMessage(
  message: NewQuizIdeaMessage,
  options?:
    | UserMessageRenderOptions
    | AssistantTextRenderOptions
    | AssistantMultipleChoiceRenderOptions
): ReactNode {
  if (message.role === 'user')
    return renderUserMessage(message, options as UserMessageRenderOptions);
  if (message.role === 'assistant')
    return renderAssistantMessage(
      message,
      options as AssistantTextRenderOptions
    );
  return null;
}
