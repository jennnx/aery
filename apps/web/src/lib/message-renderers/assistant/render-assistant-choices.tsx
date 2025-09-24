import type { ReactNode } from 'react';
import type { AeryUIMessage, ChoiceOption } from '@aery/types/ai';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { MultipleChoiceOptions } from '@aery/quiz-ui/components/multiple-choice-options';

export type AssistantChoicesRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  messageId: string;
  options: ReadonlyArray<ChoiceOption>;
  disabled: boolean;
  selectedOptionId?: string;
  onOptionClick: (optionId: string) => void;
  allowCustomInput?: boolean;
};

/**
 * Render assistant message that includes text with UI choices metadata.
 * This function returns the text portion only; the container remains
 * responsible for rendering the interactive options list.
 */
export function renderAssistantChoices(
  message: AeryUIMessage,
  options: AssistantChoicesRenderOptions
): ReactNode {
  if (message.role !== 'assistant') return null;
  if (!message.ui || message.ui.type !== 'choices') return null;

  const parts = message.parts ?? [];
  if (parts.length === 0) return null;

  const content = parts.map(part => {
    switch (part.type) {
      case 'text': {
        const text = typeof part.text === 'string' ? part.text : '';
        return text;
      }
      case 'file': {
        throw new Error('Assistant file parts are unimplemented');
      }
      case 'source-document':
      case 'source-url': {
        throw new Error('Assistant image/source parts are unimplemented');
      }
      default: {
        return null;
      }
    }
  });

  return (
    <div>
      <AssistantMessage
        messageContentClassName={options?.messageContentClassName ?? 'mt-1'}
        message={content}
        assistantLogoSrc={options?.assistantLogoSrc ?? '/aery_logo.webp'}
      />
      <MultipleChoiceOptions
        messageId={options.messageId}
        options={options.options}
        disabled={options.disabled}
        selectedOptionId={options.selectedOptionId}
        className="ml-11 max-w-[90%]"
        onOptionClick={options.onOptionClick}
      />
      {options.allowCustomInput !== true && (
        <div className="text-muted-foreground mt-2 ml-14 max-w-[90%] text-xs">
          Please choose from one of the options above.
        </div>
      )}
    </div>
  );
}
