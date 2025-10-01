import type { ReactNode } from 'react';
import type { UIMessage, UITools, UIMessagePart, InferUITool } from 'ai';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { Button } from '@aery/ui/components/button';
import { Loader } from '@aery/ui/components/loader';
import {
  isStartResearchPart,
  startResearchTool,
} from '../../tools/profile/start-research';

export type AssistantStartResearchRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  onStartResearch?: (
    toolCall: InferUITool<typeof startResearchTool>['input'],
    toolCallId: string
  ) => void;
  onGoToNewProfile?: (toolCallId: string) => void;
  onSetActiveProfile?: (toolCallId: string) => void;
};

export function renderAssistantStartResearchToolPart<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
  part: UIMessagePart<never, TOOLS>,
  index: number,
  options?: AssistantStartResearchRenderOptions
): ReactNode {
  const sr = isStartResearchPart(part);
  if (!sr) return null;
  const { state, input, output } = part;

  if (state === 'input-streaming') {
    return (
      <AssistantMessage
        key={`${message.id}-sr-loading-${index}`}
        messageContentClassName={options?.messageContentClassName ?? 'mt-1'}
        message={<Loader variant="text-shimmer" text="Thinking" />}
        assistantLogoSrc={options?.assistantLogoSrc ?? '/aery_logo.webp'}
      />
    );
  }

  if (state === 'input-available') {
    // Two sub-states: idle vs submitted-waiting. We infer submitted-waiting
    // when no output yet but a flag may not exist, so render a disabled CTA
    // when the part has a transient "submitted" hint or when a consumer
    // re-renders with state still input-available.
    const submitted = output;
    return (
      <div key={`${message.id}-sr-${index}`}>
        <AssistantMessage
          messageContentClassName={options?.messageContentClassName ?? 'mt-1'}
          message={input.messageToUser}
          assistantLogoSrc={options?.assistantLogoSrc ?? '/aery_logo.webp'}
        />
        <div className="mt-2 ml-11 flex items-center gap-3">
          <Button
            onClick={() => {
              if (!submitted)
                options?.onStartResearch?.(input, part.toolCallId);
            }}
            disabled={submitted}
          >
            {submitted ? 'Starting…' : 'Start Research'}
          </Button>
          {submitted ? (
            <span className="text-muted-foreground inline-flex items-center text-sm">
              <Loader className="mr-2" size="sm" variant="wave" /> Scheduling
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
        {output?.success ? (
          options?.onGoToNewProfile || options?.onSetActiveProfile ? (
            <div className="flex gap-2">
              {options?.onGoToNewProfile ? (
                <Button
                  variant="default"
                  onClick={() => options?.onGoToNewProfile?.(part.toolCallId)}
                >
                  Go to new profile
                </Button>
              ) : null}
              {options?.onSetActiveProfile ? (
                <Button
                  variant="secondary"
                  onClick={() => options?.onSetActiveProfile?.(part.toolCallId)}
                >
                  Set as active profile
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="rounded-lg border border-border/60 bg-muted/60 p-3">
              <div className="flex items-start gap-3">
                <Loader size="sm" variant="wave" />
                <div className="space-y-1">
                  <p className="text-sm font-medium">
                    Research started for {input.businessName}.
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Gathering fresh context now—this usually takes about a minute.
                  </p>
                  {output?.jobId ? (
                    <p className="text-xs text-muted-foreground/80">
                      Tracking job: {output.jobId}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          )
        ) : (
          <div className="text-destructive text-sm">
            Research did not start.
          </div>
        )}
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
