import type { ReactNode } from 'react';
import type { AeryUIMessage } from '@aery/types/ai';

import {
  renderUserMessage,
  type UserMessageRenderOptions,
} from './render-user-message';
import {
  renderAssistantMessage,
  type AssistantTextRenderOptions,
  type AssistantChoicesRenderOptions,
  type ConfirmCreateQuizRenderOptions,
} from './render-assistant-message';

/**
 * Entry point message renderer that delegates by role.
 */
export function renderMessage(
  message: AeryUIMessage,
  options?:
    | UserMessageRenderOptions
    | AssistantTextRenderOptions
    | AssistantChoicesRenderOptions
    | ConfirmCreateQuizRenderOptions
): ReactNode {
  if (message.role === 'user')
    return renderUserMessage(message, options as UserMessageRenderOptions);
  if (message.role === 'assistant')
    return renderAssistantMessage(
      message,
      options as AssistantTextRenderOptions | AssistantChoicesRenderOptions
    );
  return null;
}
