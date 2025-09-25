import type { ReactNode } from 'react';
import type { UIMessage, UITools, UIMessagePart } from 'ai';
import {
  renderAssistantTextPart,
  type AssistantTextRenderOptions,
} from './assistant/render-assistant-text';
import {
  renderAssistantMultipleChoiceToolPart,
  type AssistantMultipleChoiceRenderOptions,
} from './assistant/render-assistant-multiple-choice';

export type AssistantRenderOptions =
  | AssistantTextRenderOptions
  | AssistantMultipleChoiceRenderOptions
  | undefined;

export type { AssistantTextRenderOptions } from './assistant/render-assistant-text';

export function renderAssistantMessage<TOOLS extends UITools>(
  message: UIMessage<never, never, TOOLS>,
  options?: AssistantRenderOptions
): ReactNode {
  if (message.role !== 'assistant') return null;

  const parts = message.parts ?? [];
  if (parts.length === 0) return null;

  const nodes = parts.map((part: UIMessagePart<never, TOOLS>, index) => {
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
      default: {
        return null;
      }
    }
  });

  return <>{nodes}</>;
}
