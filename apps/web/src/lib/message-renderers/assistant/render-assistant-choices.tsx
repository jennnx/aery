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
  const choicesPart = message.parts.find(p => p.type === 'data-ui.choices');
  if (!choicesPart || choicesPart.type !== 'data-ui.choices') return null;

  const textContent = (message.parts ?? [])
    .filter(p => p.type === 'text')
    .map(p =>
      p.type === 'text' ? (typeof p.text === 'string' ? p.text : '') : ''
    );

  return (
    <div>
      <AssistantMessage
        messageContentClassName={options?.messageContentClassName ?? 'mt-1'}
        message={textContent}
        assistantLogoSrc={options?.assistantLogoSrc ?? '/aery_logo.webp'}
      />
      <MultipleChoiceOptions
        messageId={options.messageId}
        options={choicesPart.data.options}
        disabled={options.disabled}
        selectedOptionId={choicesPart.data.selectedOptionId}
        className="ml-11 max-w-[90%]"
        onOptionClick={options.onOptionClick}
      />
      {choicesPart.data.allowCustomInput !== true && (
        <div className="text-muted-foreground mt-2 ml-14 max-w-[90%] text-xs">
          Please choose from one of the options above.
        </div>
      )}
    </div>
  );
}
