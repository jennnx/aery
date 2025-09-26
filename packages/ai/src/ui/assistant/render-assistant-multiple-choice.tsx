import type { ReactNode } from 'react';
import type { UIMessage, UITools, UIMessagePart } from 'ai';
import {
  AssistantMessage,
  UserMessage,
} from '@aery/quiz-ui/components/message';
import { MultipleChoiceOptions } from '@aery/quiz-ui/components/multiple-choice-options';
import { Loader } from '@aery/ui/components/loader';
import { isMultipleChoicePart } from '../../tools/multiple-choice';

export type AssistantMultipleChoiceRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  disabled?: boolean;
  onMultipleChoiceSelect?: (args: {
    toolCallId: string;
    optionLabel: string;
  }) => void;
};

type MCOption = { label: string; letter: string };
type MCInputShape = {
  message?: string;
  options?: Array<MCOption>;
  allowCustomInput?: boolean;
};
type MCOutputShape = {
  chosenOption: string | null;
  customInput: string | null;
};

function isMCInputShape(x: unknown): x is MCInputShape {
  if (x == null || typeof x !== 'object') return false;
  return true;
}

function toOptions(input: MCInputShape | undefined): Array<MCOption> {
  const arr = input?.options ?? [];
  return Array.isArray(arr)
    ? arr
        .map(o =>
          o && typeof o.label === 'string' && typeof o.letter === 'string'
            ? { label: o.label, letter: o.letter }
            : null
        )
        .filter((x): x is MCOption => x !== null)
    : [];
}

export function renderAssistantMultipleChoiceToolPart<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
  part: UIMessagePart<never, TOOLS>,
  index: number,
  options?: AssistantMultipleChoiceRenderOptions
): ReactNode {
  const mc = isMultipleChoicePart(part);
  if (!mc) return null;

  const o = options ?? {};
  const callId = (part as { toolCallId?: string }).toolCallId ?? `${index}`;

  switch ((part as { state?: string }).state) {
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
      const input = isMCInputShape((part as { input?: unknown }).input)
        ? ((part as { input?: unknown }).input as MCInputShape)
        : undefined;
      const opts = toOptions(input).map(opt => ({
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
      const input = isMCInputShape((part as { input?: unknown }).input)
        ? ((part as { input?: unknown }).input as MCInputShape)
        : undefined;
      const output = (part as { output?: MCOutputShape }).output;
      const opts = toOptions(input).map(opt => ({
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
          <UserMessage
            message={output?.chosenOption || output?.customInput}
            messageClassName="my-4"
          />
        </div>
      );
    }
    case 'output-error': {
      return (
        <div key={`${callId}-error`} className="text-destructive ml-11 text-sm">
          Error: {(part as { errorText?: string }).errorText}
        </div>
      );
    }
    default:
      return null;
  }
}
