import type { ReactNode } from 'react';
import type { UIMessage, UITools, UIMessagePart } from 'ai';
import { Tool } from '@aery/ui/components/ai-elements/tool';
import { isCheckUrlToolPart } from '../../tools/onboarding/check-url-tool';

export type AssistantCheckUrlRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  defaultOpen?: boolean;
};

export function renderAssistantCheckUrlToolPart<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
  part: UIMessagePart<never, TOOLS>,
  index: number,
  _options?: AssistantCheckUrlRenderOptions
): ReactNode {
  const isPart = isCheckUrlToolPart(part);
  if (!isPart) return null;
  return (
    <Tool
      key={`${message.id}-check-url-${index}`}
      className="ml-11 w-full max-w-md"
      toolPart={{
        type: 'Validating Website URL',
        state: part.state,
        input: part.input,
        output: part.output,
        toolCallId: part.toolCallId,
        errorText: part.errorText,
      }}
    />
  );
}
