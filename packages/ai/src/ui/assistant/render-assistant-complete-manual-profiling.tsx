import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { Loader } from '@aery/ui/components/loader';
import type { UIMessage, UIMessagePart, UITools } from 'ai';
import type { ReactNode } from 'react';
import { isCompleteManualProfilingPart } from '../../tools/profile/complete-manual-profiling';

export type AssistantCompleteManualProfilingRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
};

type AssistantCompleteManualProfilingToolPartProps<TOOLS extends UITools> = {
  message: UIMessage<unknown, never, TOOLS>;
  part: UIMessagePart<never, TOOLS>;
  index: number;
  options?: AssistantCompleteManualProfilingRenderOptions;
};

function AssistantCompleteManualProfilingToolPart<TOOLS extends UITools>({
  message,
  part,
  index,
  options,
}: AssistantCompleteManualProfilingToolPartProps<TOOLS>) {
  const cmp = isCompleteManualProfilingPart(part);

  if (!cmp) return null;
  const { state } = part;

  if (state === 'input-streaming') {
    return (
      <AssistantMessage
        key={`${message.id}-cmp-loading-${index}`}
        messageContentClassName={options?.messageContentClassName ?? 'mt-1'}
        message={<Loader variant="text-shimmer" text="Thinking" />}
        assistantLogoSrc={options?.assistantLogoSrc ?? '/aery_logo.webp'}
      />
    );
  }

  if (state === 'input-available') {
    return (
      <AssistantMessage
        key={`${message.id}-cmp-${index}`}
        messageContentClassName={options?.messageContentClassName ?? 'mt-1'}
        message={<Loader variant="loading-dots" text="Creating your profile" />}
        assistantLogoSrc={options?.assistantLogoSrc ?? '/aery_logo.webp'}
      />
    );
  }

  return null;
}

export function renderAssistantCompleteManualProfilingToolPart<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
  part: UIMessagePart<never, TOOLS>,
  index: number,
  options?: AssistantCompleteManualProfilingRenderOptions
): ReactNode {
  return (
    <AssistantCompleteManualProfilingToolPart
      key={`${message.id}-cmp-${index}`}
      message={message}
      part={part}
      index={index}
      options={options}
    />
  );
}
