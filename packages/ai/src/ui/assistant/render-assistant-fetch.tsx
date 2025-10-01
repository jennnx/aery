import type { ReactNode } from 'react';
import type { UIMessage, UITools, UIMessagePart } from 'ai';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { Tool } from '@aery/ui/components/ai-elements/tool';
import { isFetchToolPart } from '../../tools/fetch';

export type AssistantFetchRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  defaultOpen?: boolean;
};

export function renderAssistantFetchToolPart<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
  part: UIMessagePart<never, TOOLS>,
  index: number,
  options?: AssistantFetchRenderOptions
): ReactNode {
  const fetchToolPart = isFetchToolPart(part);
  if (!fetchToolPart) return null;

  return (
    <AssistantMessage
      key={`${message.id}-fetch-${index}`}
      message={
        <Tool
          className="w-full max-w-md"
          toolPart={{
            type: 'Searching the Web',
            state: part.state,
            input: part.input,
            output: part.output,
            toolCallId: part.toolCallId,
            errorText: part.errorText,
          }}
        />
      }
      assistantLogoSrc={options?.assistantLogoSrc}
      messageContentClassName={options?.messageContentClassName}
    />
  );
}
