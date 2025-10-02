import type { ReactNode } from 'react';
import type { UIMessage, UITools, UIMessagePart } from 'ai';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { Tool } from '@aery/ui/components/ai-elements/tool';
import {
  isSaveCustomBusinessInformationPart,
  saveCustomBusinessInformationTool,
} from '../../tools/onboarding/save-custom-business-info';
import type { InferUITool } from 'ai';
import { Loader } from '@aery/ui/components/loader';

export type AssistantSaveCustomBusinessInfoRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
};

export function renderAssistantSaveCustomBusinessInformationPart<
  TOOLS extends UITools,
>(
  message: UIMessage<unknown, never, TOOLS>,
  part: UIMessagePart<never, TOOLS>,
  index: number,
  options?: AssistantSaveCustomBusinessInfoRenderOptions
): ReactNode {
  const scbPart = isSaveCustomBusinessInformationPart(part);
  if (!scbPart) return null;

  const { state, input, output } = part;
  const logo = options?.assistantLogoSrc ?? '/aery_logo.webp';
  const contentClass = options?.messageContentClassName ?? 'mt-1';

  if (state === 'input-streaming') {
    return (
      <AssistantMessage
        key={`${message.id}-scb-loading-${index}`}
        assistantLogoSrc={logo}
        messageContentClassName={contentClass}
        message={<Loader variant="text-shimmer" text="Saving details" />}
      />
    );
  }

  if (state === 'input-available') {
    const data = input as InferUITool<
      typeof saveCustomBusinessInformationTool
    >['input'];

    return (
      <AssistantMessage
        key={`${message.id}-scb-${index}`}
        assistantLogoSrc={logo}
        messageContentClassName={contentClass}
        message={data.messageToUser}
      />
    );
  }

  if (state === 'output-available') {
    const result = output as InferUITool<
      typeof saveCustomBusinessInformationTool
    >['output'];

    return (
      <Tool
        key={`${message.id}-scb-output-${index}`}
        className="ml-11 w-full max-w-md"
        toolPart={{
          type: result?.success
            ? 'Business details saved'
            : 'Unable to save details',
          state: state,
          input,
          output,
          toolCallId: part.toolCallId,
          errorText: result?.error ?? part.errorText,
        }}
      />
    );
  }

  if (state === 'output-error') {
    return (
      <Tool
        key={`${message.id}-scb-error-${index}`}
        className="ml-11 w-full max-w-md"
        toolPart={{
          type: 'Unable to save details',
          state,
          input,
          output,
          toolCallId: part.toolCallId,
          errorText: part.errorText,
        }}
      />
    );
  }

  return null;
}
