import type { ReactNode } from 'react';
import type { NewQuizIdeaMessage } from '../../../hooks/use-create-new-quiz-idea-chat';
import {
  AssistantMessage,
  UserMessage,
} from '@aery/quiz-ui/components/message';
import { MultipleChoiceOptions } from '@aery/quiz-ui/components/multiple-choice-options';
import { Loader } from '@aery/ui/components/loader';

export type AssistantMultipleChoiceRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  disabled?: boolean;
  onMultipleChoiceSelect?: (args: {
    toolCallId: string;
    optionLabel: string;
  }) => void;
};

export function renderAssistantMultipleChoiceToolPart(
  message: NewQuizIdeaMessage,
  part: NewQuizIdeaMessage['parts'][number],
  index: number,
  options: AssistantMultipleChoiceRenderOptions | undefined
): ReactNode {
  if (part.type !== 'tool-createMultipleChoiceMessageTool') return null;

  const o = options ?? {};
  const callId = part.toolCallId as string;
  switch (part.state) {
    case 'input-streaming': {
      return (
        <AssistantMessage
          key={`${message.id}-mc-loading-${index}`}
          messageContentClassName={o.messageContentClassName ?? 'mt-1'}
          message={<Loader variant="text-shimmer" text="Thinking" />}
          assistantLogoSrc={o.assistantLogoSrc ?? '/aery_logo.webp'}
        />
      );
    }
    case 'input-available': {
      const input = part.input as {
        message?: string;
        options?: Array<{ label: string; letter: string }>;
        allowCustomInput?: boolean;
      };
      const opts = (input?.options ?? []).map(opt => ({
        id: opt.label,
        label: opt.label,
        letter: opt.letter,
      }));
      return (
        <div key={`${message.id}-mc-${index}`}>
          {typeof input?.message === 'string' && input.message ? (
            <AssistantMessage
              messageContentClassName={o.messageContentClassName ?? 'mt-1'}
              message={input.message}
              assistantLogoSrc={o.assistantLogoSrc ?? '/aery_logo.webp'}
            />
          ) : null}
          <MultipleChoiceOptions
            messageId={message.id}
            options={opts}
            disabled={o.disabled}
            className="ml-11 max-w-[90%]"
            onOptionClick={optionId => {
              const chosen =
                opts.find(x => x.id === optionId)?.label ?? optionId;
              o.onMultipleChoiceSelect?.({
                toolCallId: callId,
                optionLabel: chosen,
              });
            }}
          />
        </div>
      );
    }
    case 'output-available': {
      const input = part.input as {
        message?: string;
        options?: Array<{ label: string; letter: string }>;
      };
      const output = part.output as
        | { chosenOption?: string | null }
        | undefined;
      const opts = (input?.options ?? []).map(opt => ({
        id: opt.label,
        label: opt.label,
        letter: opt.letter,
      }));
      const selectedId = output?.chosenOption ?? undefined;
      return (
        <div key={`${message.id}-mc-out-${index}`}>
          {typeof input?.message === 'string' && input.message ? (
            <AssistantMessage
              messageContentClassName={o.messageContentClassName ?? 'mt-1'}
              message={input.message}
              assistantLogoSrc={o.assistantLogoSrc ?? '/aery_logo.webp'}
            />
          ) : null}
          <MultipleChoiceOptions
            messageId={message.id}
            options={opts}
            disabled={true}
            selectedOptionId={selectedId ?? undefined}
            className="ml-11 max-w-[90%]"
            onOptionClick={() => {}}
          />
          {/* Display the user's selection as a message */}
          <UserMessage message={output?.chosenOption} messageClassName="my-4" />
        </div>
      );
    }
    case 'output-error': {
      return (
        <div key={`${callId}-error`} className="text-destructive ml-11 text-sm">
          Error: {part.errorText}
        </div>
      );
    }
  }
  return null;
}
