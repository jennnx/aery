import type { ReactNode } from 'react';
import type { UIMessage, UITools, UIMessagePart, InferUITool } from 'ai';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { Button } from '@aery/ui/components/button';
import { Loader } from '@aery/ui/components/loader';
import {
  isConfirmIdeateQuizFlowPart,
  confirmIdeateQuizTool,
} from '../../tools/new-quiz/start-ideation';

export type AssistantStartIdeationRenderOptions = {
  onStartIdeation?: (
    toolCall: InferUITool<typeof confirmIdeateQuizTool>['input'],
    toolCallId: string
  ) => void;
};

export function renderAssistantStartIdeationToolPart<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
  part: UIMessagePart<never, TOOLS>,
  index: number,
  options?: AssistantStartIdeationRenderOptions
): ReactNode {
  const ideationPart = isConfirmIdeateQuizFlowPart(part);
  if (!ideationPart) return null;
  const { state, input, output } = part;

  if (state === 'input-streaming') {
    return (
      <AssistantMessage
        key={`${message.id}-sr-loading-${index}`}
        messageContentClassName={'mt-1'}
        message={<Loader variant="text-shimmer" text="Thinking" />}
        assistantLogoSrc={'/aery_logo.webp'}
      />
    );
  }

  if (state === 'input-available') {
    const submitted = output;
    return (
      <div key={`${message.id}-sr-${index}`}>
        <AssistantMessage
          messageContentClassName={'mt-1'}
          message={input.shortMessage}
          assistantLogoSrc={'/aery_logo.webp'}
        />
        <div className="mt-2 ml-11 flex items-center gap-3">
          <Button
            onClick={() => {
              if (!submitted)
                options?.onStartIdeation?.(input, part.toolCallId);
            }}
            disabled={submitted}
          >
            {submitted ? 'Starting…' : 'Start Brainstorming'}
          </Button>
          {submitted ? (
            <span className="text-muted-foreground inline-flex items-center text-sm">
              <Loader className="mr-2" size="sm" variant="wave" /> Generating
              and preparing…
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  if (state === 'output-available') {
    return (
      <div key={`${message.id}-sr-out-${index}`} className="mt-2 ml-11">
        success
      </div>
    );
  }

  if (state === 'output-error') {
    return (
      <div key={`${message.id}-sr-error-${index}`} className="mt-2 ml-11">
        <div className="text-destructive text-sm">Error: {part.errorText}</div>
      </div>
    );
  }

  return null;
}
