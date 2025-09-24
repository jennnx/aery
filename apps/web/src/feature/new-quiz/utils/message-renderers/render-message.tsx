import type { ReactNode } from 'react';
import type { NewQuizIdeaMessage } from '../../hooks/use-create-new-quiz-idea-chat';

import {
  renderUserMessage,
  type UserMessageRenderOptions,
} from './render-user-message';
import {
  renderAssistantMessage,
  type AssistantTextRenderOptions,
  type ConfirmCreateQuizRenderOptions,
  type AssistantMultipleChoiceRenderOptions,
} from './render-assistant-message';

/**
 * Entry point message renderer that delegates by role.
 */
export function renderMessage(
  message: NewQuizIdeaMessage,
  options?:
    | UserMessageRenderOptions
    | AssistantTextRenderOptions
    | ConfirmCreateQuizRenderOptions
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
