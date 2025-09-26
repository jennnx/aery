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
import {
  renderAssistantUrlValidatorToolPart,
  type AssistantUrlValidatorRenderOptions,
} from './assistant/render-assistant-url-validator';

export type AssistantRenderOptions =
  | AssistantTextRenderOptions
  | AssistantMultipleChoiceRenderOptions
  | AssistantUrlValidatorRenderOptions
  | undefined;

export type { AssistantTextRenderOptions } from './assistant/render-assistant-text';

export function renderAssistantMessage<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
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
      case 'tool-urlValidatorTool': {
        return renderAssistantUrlValidatorToolPart(
          message,
          part,
          index,
          options as AssistantUrlValidatorRenderOptions | undefined
        );
      }
      default: {
        return null;
      }
    }
  });

  return <>{nodes}</>;
}
