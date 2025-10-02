import { renderMessage } from '@aery/ai/ui';
import { renderAssistantConfirmCreateQuizPart } from './message-renderers/assistant/render-assistant-confirm-create-quiz';
import type { AssistantStartIdeationRenderOptions } from '@aery/ai/ui';
import type { NewQuizIdeaMessage } from '../hooks/use-create-new-quiz-idea-chat';
import type { ChooseIdeaItem } from '@aery/ai';

export type NewQuizRenderOptions = Pick<
  AssistantStartIdeationRenderOptions,
  'onStartIdeation'
> & {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  onMultipleChoiceSelect?: (args: {
    toolCallId: string;
    optionLabel: string;
  }) => void;
  researchStarted?: boolean;
  onChooseIdea?: (args: { toolCallId: string; idea: ChooseIdeaItem }) => void;
};

export function renderNewQuizMessage(
  message: NewQuizIdeaMessage,
  options: NewQuizRenderOptions,
  handlers: {
    onConfirm: (args: {
      toolCallId: string;
      title: string;
      purpose: string;
      fullDetails: string;
    }) => void;
  }
) {
  const parts = message.parts ?? [];
  const confirmParts = parts.filter(
    part => part.type === 'tool-confirmCreateQuiz'
  );

  if (confirmParts.length === 0) {
    return renderMessage(message, {
      messageContentClassName: options.messageContentClassName ?? 'mt-1',
      assistantLogoSrc: options.assistantLogoSrc ?? '/aery_logo.webp',
      onStartIdeation: options.onStartIdeation,
      onMultipleChoiceSelect: options.onMultipleChoiceSelect,
      researchStarted: options.researchStarted,
      onChooseIdea: options.onChooseIdea,
    });
  }

  const otherParts = parts.filter(
    part => part.type !== 'tool-confirmCreateQuiz'
  );

  const baseNode =
    otherParts.length > 0
      ? renderMessage(
          { ...message, parts: otherParts },
          {
            messageContentClassName: options.messageContentClassName ?? 'mt-1',
            assistantLogoSrc: options.assistantLogoSrc ?? '/aery_logo.webp',
            onStartIdeation: options.onStartIdeation,
            onMultipleChoiceSelect: options.onMultipleChoiceSelect,
            researchStarted: options.researchStarted,
            onChooseIdea: options.onChooseIdea,
          }
        )
      : null;

  const confirmNodes = confirmParts.map((part, index) =>
    renderAssistantConfirmCreateQuizPart(message, part, index, {
      assistantLogoSrc: options.assistantLogoSrc,
      messageContentClassName: options.messageContentClassName,
      onConfirm: handlers.onConfirm,
    })
  );

  return (
    <>
      {baseNode}
      {confirmNodes}
    </>
  );
}
