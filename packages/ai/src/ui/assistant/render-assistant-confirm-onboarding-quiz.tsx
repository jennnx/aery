import type { ReactNode } from 'react';
import type { UIMessage, UITools, UIMessagePart, InferUITool } from 'ai';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { Button } from '@aery/ui/components/button';
import { Loader } from '@aery/ui/components/loader';
import {
  confirmOnboardingQuizTool,
  isConfirmOnboardingQuizPart,
} from '../../tools/onboarding/confirm-onboarding-quiz';

export type AssistantConfirmOnboardingQuizRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  onConfirm?: (
    toolCallId: string,
    input: InferUITool<typeof confirmOnboardingQuizTool>['input']
  ) => void;
  disabled?: boolean;
};

export function renderAssistantConfirmOnboardingQuizPart<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
  part: UIMessagePart<never, TOOLS>,
  index: number,
  options?: AssistantConfirmOnboardingQuizRenderOptions
): ReactNode {
  const confirmPart = isConfirmOnboardingQuizPart(part);
  if (!confirmPart) return null;

  const { state, input, output } = part;
  const logo = options?.assistantLogoSrc ?? '/aery_logo.webp';
  const contentClass = options?.messageContentClassName ?? 'mt-1';

  if (state === 'input-streaming') {
    return (
      <AssistantMessage
        key={`${message.id}-onboarding-confirm-loading-${index}`}
        assistantLogoSrc={logo}
        messageContentClassName={contentClass}
        message={<Loader variant="text-shimmer" text="Preparing" />}
      />
    );
  }

  if (state === 'input-available') {
    const data = input as InferUITool<
      typeof confirmOnboardingQuizTool
    >['input'];
    return (
      <div key={`${message.id}-onboarding-confirm-${index}`}>
        <AssistantMessage
          assistantLogoSrc={logo}
          messageContentClassName={contentClass}
          message={data.shortMessage}
        />
        {data.recap ? (
          <div className="border-border/60 bg-muted/60 text-muted-foreground mt-2 ml-11 rounded-md border px-4 py-3 text-sm">
            {data.recap}
          </div>
        ) : null}
        <div className="mt-3 ml-11">
          <Button
            type="button"
            size="lg"
            onClick={() => options?.onConfirm?.(part.toolCallId, data)}
            disabled={options?.disabled === true}
            className="rounded-full"
          >
            Let’s go!
          </Button>
        </div>
      </div>
    );
  }

  if (state === 'output-available') {
    const result = output as InferUITool<
      typeof confirmOnboardingQuizTool
    >['output'];
    return (
      <AssistantMessage
        key={`${message.id}-onboarding-confirm-output-${index}`}
        assistantLogoSrc={logo}
        messageContentClassName={contentClass}
        message={
          result?.confirmed
            ? 'Awesome — getting things ready now.'
            : 'Okay, no worries. Let me know if you need anything else.'
        }
      />
    );
  }

  if (state === 'output-error') {
    return (
      <div
        key={`${message.id}-onboarding-confirm-error-${index}`}
        className="text-destructive mt-2 ml-11 text-sm"
      >
        {part.errorText ?? 'Something went wrong while starting the quiz.'}
      </div>
    );
  }

  return null;
}
