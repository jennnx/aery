import type { ReactNode } from 'react';
import type { UIMessage, UITools, UIMessagePart } from 'ai';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { Loader } from '@aery/ui/components/loader';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  isStartOnboardingIdeationPart,
  startOnboardingIdeationTool,
} from '../../tools/onboarding/start-onboarding-ideation';
import type { InferUITool } from 'ai';
import { ChooseIdeaCarousel } from './choose-idea-carousel';
import type { ChooseIdeaItem } from '../../tools/new-quiz/choose-idea';

export type AssistantStartOnboardingIdeationRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  onboardingIdeationState?: 'idle' | 'waiting-research' | 'running';
  onCreate?: (idea: ChooseIdeaItem) => void;
};

const statusCopy: Record<
  NonNullable<
    AssistantStartOnboardingIdeationRenderOptions['onboardingIdeationState']
  >,
  { title: string; body: string }
> = {
  idle: {
    title: 'Preparing brainstorm',
    body: 'Getting everything ready to start brainstorming quiz ideas.',
  },
  'waiting-research': {
    title: 'Finishing research',
    body: 'Wrapping up the business research before generating ideas—hang tight.',
  },
  running: {
    title: 'Drafting quiz concepts',
    body: 'Synthesizing your business insights into three high-converting quiz pitches.',
  },
};

function renderStatusCard(
  state: NonNullable<
    AssistantStartOnboardingIdeationRenderOptions['onboardingIdeationState']
  >
) {
  const copy = statusCopy[state];
  return (
    <div className="border-border/70 bg-muted/60 mt-2 ml-11 rounded-lg border p-4">
      <div className="flex items-start gap-3">
        <Loader variant="wave" size="sm" />
        <div className="space-y-1 text-sm">
          <p className="font-medium">{copy.title}</p>
          <p className="text-muted-foreground">{copy.body}</p>
        </div>
      </div>
    </div>
  );
}

export function renderAssistantStartOnboardingIdeationToolPart<
  TOOLS extends UITools,
>(
  message: UIMessage<unknown, never, TOOLS>,
  part: UIMessagePart<never, TOOLS>,
  index: number,
  options?: AssistantStartOnboardingIdeationRenderOptions
): ReactNode {
  const ideationPart = isStartOnboardingIdeationPart(part);
  if (!ideationPart) return null;

  const { state, input, output } = part;
  const logo = options?.assistantLogoSrc ?? '/aery_logo.webp';
  const contentClass = options?.messageContentClassName ?? 'mt-1';
  const onboardingState = options?.onboardingIdeationState ?? 'idle';

  if (state === 'input-streaming') {
    return (
      <AssistantMessage
        key={`${message.id}-oi-loading-${index}`}
        messageContentClassName={contentClass}
        message={<Loader variant="text-shimmer" text="Thinking" />}
        assistantLogoSrc={logo}
      />
    );
  }

  if (state === 'input-available') {
    return (
      <div key={`${message.id}-oi-${index}`}>
        <AssistantMessage
          messageContentClassName={contentClass}
          message={
            (input as InferUITool<typeof startOnboardingIdeationTool>['input'])
              .messageToUser
          }
          assistantLogoSrc={logo}
        />
        {renderStatusCard(onboardingState)}
      </div>
    );
  }

  if (state === 'output-available') {
    const result = output as InferUITool<
      typeof startOnboardingIdeationTool
    >['output'];

    if (!result?.success) {
      return (
        <div key={`${message.id}-oi-error-${index}`} className="mt-2 ml-11">
          <div className="border-destructive/40 bg-destructive/10 text-destructive flex items-start gap-2 rounded-md border px-3 py-2 text-sm">
            <AlertTriangle className="mt-0.5 size-4" />
            <span>
              {result?.error ??
                part.errorText ??
                'We could not generate quiz ideas. Please try again.'}
            </span>
          </div>
        </div>
      );
    }

    const ideas = (result.ideas ?? []) as ChooseIdeaItem[];

    return (
      <div key={`${message.id}-oi-output-${index}`} className="mt-2">
        <div className="border-border/80 bg-muted/30 ml-11 rounded-xl border p-4">
          <div className="flex items-start gap-3">
            <div className="flex size-9 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500">
              <CheckCircle2 aria-hidden className="size-4" />
            </div>
            <div className="space-y-1 text-sm">
              <p className="font-medium">Brainstorm ready</p>
              <p className="text-muted-foreground">
                Here are three quiz concepts tailored to your business. Pick one
                or ask for tweaks.
              </p>
            </div>
          </div>
        </div>

        {ideas.length > 0 ? (
          <div className="mt-6 ml-11">
            <ChooseIdeaCarousel
              callId={part.toolCallId}
              ideas={ideas}
              onCreate={options?.onCreate}
            />
          </div>
        ) : null}
      </div>
    );
  }

  if (state === 'output-error') {
    return (
      <div key={`${message.id}-oi-failed-${index}`} className="mt-2 ml-11">
        <div className="border-destructive/40 bg-destructive/10 text-destructive flex items-start gap-2 rounded-md border px-3 py-2 text-sm">
          <AlertTriangle className="mt-0.5 size-4" />
          <span>
            {part.errorText ??
              'Something went wrong while generating quiz ideas. Please try again.'}
          </span>
        </div>
      </div>
    );
  }

  return null;
}
