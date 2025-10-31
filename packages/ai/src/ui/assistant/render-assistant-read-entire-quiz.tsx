import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { Tool } from '@aery/ui/components/ai-elements/tool';
import type { UIMessage, UIMessagePart, UITools } from 'ai';
import type { ReactNode } from 'react';
import { isReadEntireQuizToolPart } from '../../tools/quizzes/read-entire-quiz';

export type AssistantReadEntireQuizRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  defaultOpen?: boolean;
};

export function renderAssistantReadEntireQuizToolPart<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
  part: UIMessagePart<never, TOOLS>,
  index: number,
  options?: AssistantReadEntireQuizRenderOptions
): ReactNode {
  const readEntireQuizToolPart = isReadEntireQuizToolPart(part);
  if (!readEntireQuizToolPart) return null;

  return (
    <AssistantMessage
      key={`${message.id}-read-entire-quiz-${index}`}
      message={
        <div className="pl-12 ">
          <Tool
            className="w-full"
            toolPart={{
              type: 'Reading Quiz',
              state: part.state ?? 'input-streaming',
              input: part.input,
              output: part.output,
              toolCallId: part.toolCallId,
              errorText: part.errorText,
            }}
          />
        </div>
      }
      assistantLogoConfig={{ type: 'none' }}
      messageContentClassName={options?.messageContentClassName}
    />
  );
}
