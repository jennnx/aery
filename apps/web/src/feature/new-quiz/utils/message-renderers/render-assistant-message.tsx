import type { ReactNode } from 'react';
import type { NewQuizIdeaMessage } from '../../hooks/use-create-new-quiz-idea-chat';

import {
  renderAssistantTextPart,
  type AssistantTextRenderOptions,
} from './assistant/render-assistant-text';
import {
  renderAssistantConfirmCreateQuizPart,
  type ConfirmCreateQuizRenderOptions,
} from './assistant/render-assistant-confirm-create-quiz';
import {
  renderAssistantMultipleChoiceToolPart,
  type AssistantMultipleChoiceRenderOptions,
} from './assistant/render-assistant-multiple-choice';

/**
 * Render an assistant-authored message.
 * Supports:
 * - Plain text
 * - Text with choices metadata (container renders interactive options)
 */
export type { AssistantTextRenderOptions } from './assistant/render-assistant-text';
export type { ConfirmCreateQuizRenderOptions } from './assistant/render-assistant-confirm-create-quiz';
export type { AssistantMultipleChoiceRenderOptions } from './assistant/render-assistant-multiple-choice';

export function renderAssistantMessage(
  message: NewQuizIdeaMessage,
  options?:
    | AssistantTextRenderOptions
    | ConfirmCreateQuizRenderOptions
    | AssistantMultipleChoiceRenderOptions
): ReactNode {
  if (message.role !== 'assistant') return null;

  const parts = message.parts ?? [];
  if (parts.length === 0) return null;

  const nodes = parts.map((part, index) => {
    switch (part.type) {
      case 'text': {
        return renderAssistantTextPart(
          message,
          part,
          index,
          options as AssistantTextRenderOptions | undefined
        );
      }

      case 'tool-createMultipleChoiceMessageTool': {
        return renderAssistantMultipleChoiceToolPart(
          message,
          part,
          index,
          options as AssistantMultipleChoiceRenderOptions | undefined
        );
      }

      case 'tool-createQuizFromDetailsTool': {
        return renderAssistantConfirmCreateQuizPart(
          message,
          part,
          index,
          options as ConfirmCreateQuizRenderOptions
        );
      }
      default: {
        return null;
      }
    }
  });

  return <>{nodes}</>;
}
