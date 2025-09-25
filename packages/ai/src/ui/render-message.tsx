import type { ReactNode } from 'react';
import type { UIMessage, UITools } from 'ai';
import {
  renderUserMessage,
  type UserMessageRenderOptions,
} from './render-user-message';
import {
  renderAssistantMessage,
  type AssistantTextRenderOptions,
} from './render-assistant-message';
import type { AssistantMultipleChoiceRenderOptions } from './assistant/render-assistant-multiple-choice';

export function renderMessage<TOOLS extends UITools>(
  message: UIMessage<never, never, TOOLS>,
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
