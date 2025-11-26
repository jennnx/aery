import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { Loader } from '@aery/ui/components/loader';
import { ShinyButton } from '@aery/ui/components/shiny-button';
import type { InferUITool, UIMessage, UIMessagePart, UITools } from 'ai';
import { CheckCircle2, LoaderCircleIcon, Sparkles } from 'lucide-react';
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
      <div key={`${message.id}-sr-${index}`} className="mt-3 ml-12">
        <ShinyButton
          onClick={() => {
            if (!researchStarted) options?.onStartIdeation?.(input, part.toolCallId);
          }}
          disabled={researchStarted}
          className="h-10 px-6 font-medium shadow-md transition-all hover:scale-105 active:scale-95"
        >
          {researchStarted ? (
            <div className="flex items-center gap-2.5">
              <span>Brainstorming</span>
              <LoaderCircleIcon className="size-4 animate-spin" />
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Sparkles className="size-4" />
              <span>Start Brainstorming</span>
            </div>
          )}
        </ShinyButton>
      </div>
    );
  }

  if (state === 'output-available') {
    const ideaCount = output.length;

    return (
      <div key={`${message.id}-sr-out-${index}`} className="text-foreground mt-3 ml-12 text-base">
        <div className="border-border/60 bg-muted/30 rounded-xl border p-4 shadow-sm">
          <div className="flex items-start gap-3.5">
            <div className="flex size-8 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500">
              <CheckCircle2 aria-hidden={true} className="size-4.5" />
            </div>
            <div className="space-y-1">
              <p className="font-semibold tracking-tight text-foreground">Brainstorm ready</p>
              <p className="text-muted-foreground text-sm leading-relaxed">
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
      <div key={`${message.id}-sr-error-${index}`} className="mt-3 ml-12">
        <div className="text-destructive font-medium text-sm">Error: {part.errorText}</div>
      </div>
    );
  }

  return null;
}
