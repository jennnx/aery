import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { Button } from '@aery/ui/components/button';
import { Loader } from '@aery/ui/components/loader';
import type { InferUITool, UIMessage, UIMessagePart, UITools } from 'ai';
import { CheckCircle2, LoaderCircleIcon, Wand2 } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  type confirmIdeateQuizTool,
  isConfirmIdeateQuizFlowPart,
} from '../../tools/new-quiz/start-ideation';

export type AssistantStartIdeationRenderOptions = {
  onStartIdeation?: (
    toolCall: InferUITool<typeof confirmIdeateQuizTool>['input'],
    toolCallId: string
  ) => void;
  researchStarted?: boolean;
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
    const { researchStarted } = options ?? {};
    return (
      <div key={`${message.id}-sr-${index}`}>
        <AssistantMessage
          messageContentClassName={'mt-1'}
          message={input.shortMessage}
          assistantLogoSrc={'/aery_logo.webp'}
        />
        <div className="mt-2 ml-16 flex items-center gap-3">
          <Button
            onClick={() => {
              if (!researchStarted) options?.onStartIdeation?.(input, part.toolCallId);
            }}
            disabled={researchStarted}
            className="!text-primary-foreground cursor-pointer"
          >
            {researchStarted ? (
              <div className="flex items-center gap-2">
                <span>Ideating</span>
                <LoaderCircleIcon className="size-4 animate-spin" />
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span>Start Ideation</span>
                <Wand2 className="size-4" />
                <span>15</span>
              </div>
            )}
          </Button>
        </div>
      </div>
    );
  }

  if (state === 'output-available') {
    const ideaCount = output.length;

    return (
      <div key={`${message.id}-sr-out-${index}`} className="text-foreground mt-2 ml-11 text-sm">
        <div className="border-border/80 bg-muted/30 rounded-xl border p-4">
          <div className="flex items-start gap-3">
            <div className="flex size-9 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500">
              <CheckCircle2 aria-hidden={true} className="size-4" />
            </div>
            <div className="space-y-1">
              <p className="font-medium">Brainstorm ready</p>
              <p className="text-muted-foreground">
                {ideaCount > 0
                  ? `We drafted ${ideaCount} quiz concepts. The assistant will walk you through them next.`
                  : 'Your quiz ideas are ready. The assistant will walk you through them next.'}
              </p>
            </div>
          </div>
        </div>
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
