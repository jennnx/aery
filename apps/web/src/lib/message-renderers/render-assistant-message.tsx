import type { ReactNode } from 'react';
import type { AeryUIMessage } from '@aery/types/ai';

import { type AssistantChoicesRenderOptions } from './assistant/render-assistant-choices';
import { type AssistantTextRenderOptions } from './assistant/render-assistant-text';
import {
  renderAssistantConfirmCreateQuiz,
  type ConfirmCreateQuizRenderOptions,
} from './assistant/render-assistant-confirm-create-quiz';
import { MultipleChoiceOptions } from '@aery/quiz-ui/components/multiple-choice-options';
import { AssistantMessage } from '@aery/quiz-ui/components/message';

/**
 * Render an assistant-authored message.
 * Supports:
 * - Plain text
 * - Text with choices metadata (container renders interactive options)
 */
export type { AssistantChoicesRenderOptions } from './assistant/render-assistant-choices';
export type { AssistantTextRenderOptions } from './assistant/render-assistant-text';
export type { ConfirmCreateQuizRenderOptions } from './assistant/render-assistant-confirm-create-quiz';

export function renderAssistantMessage(
  message: AeryUIMessage,
  options?:
    | AssistantTextRenderOptions
    | AssistantChoicesRenderOptions
    | ConfirmCreateQuizRenderOptions
): ReactNode {
  if (message.role !== 'assistant') return null;

  const parts = message.parts ?? [];
  if (parts.length === 0) return null;

  const nodes = parts.map((part, index) => {
    switch (part.type) {
      case 'text': {
        const text = typeof part.text === 'string' ? part.text : '';
        if (!text) return null;
        return (
          <AssistantMessage
            key={`${message.id}-text-${index}`}
            messageContentClassName={
              (options as AssistantTextRenderOptions | undefined)
                ?.messageContentClassName ?? 'mt-1'
            }
            message={text}
            assistantLogoSrc={
              (options as AssistantTextRenderOptions | undefined)
                ?.assistantLogoSrc ?? '/aery_logo.webp'
            }
          />
        );
      }
      case 'data-ui.choices': {
        const o = options as AssistantChoicesRenderOptions;
        return (
          <div key={`${message.id}-choices-${index}`}>
            <MultipleChoiceOptions
              messageId={o.messageId}
              options={part.data.options}
              disabled={o.disabled}
              selectedOptionId={part.data.selectedOptionId}
              className="ml-11 max-w-[90%]"
              onOptionClick={o.onOptionClick}
            />
            {part.data.allowCustomInput !== true && (
              <div className="text-muted-foreground mt-2 ml-14 max-w-[90%] text-xs">
                Please choose from one of the options above.
              </div>
            )}
          </div>
        );
      }
      case 'tool-createQuizFromDetails': {
        return (
          <div key={`${message.id}-confirm-${index}`}>
            {renderAssistantConfirmCreateQuiz(
              message,
              options as ConfirmCreateQuizRenderOptions
            )}
          </div>
        );
      }
      default: {
        return null;
      }
    }
  });

  return <>{nodes}</>;
}
