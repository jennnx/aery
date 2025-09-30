import type { ReactNode } from 'react';
import type { UIMessage, UITools, UIMessagePart } from 'ai';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { Loader } from '@aery/ui/components/loader';
import { isChooseIdeaToolPart } from '../../tools/new-quiz/choose-idea';
import { ChooseIdeaCarousel } from './choose-idea-carousel';
import type { ChooseIdeaItem } from './choose-idea-shared';

export type AssistantChooseIdeaRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  disabled?: boolean;
  // Optional callback for when a user selects an idea. Wiring is out of scope for now.
  onChooseIdea?: (args: { toolCallId: string; idea: ChooseIdeaItem }) => void;
};

export function renderAssistantChooseIdeaToolPart<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
  part: UIMessagePart<never, TOOLS>,
  index: number,
  options?: AssistantChooseIdeaRenderOptions
): ReactNode {
  const choose = isChooseIdeaToolPart(part);
  if (!choose) return null;

  const o = options ?? {};
  const callId = part.toolCallId;
  const state = part.state;

  if (state === 'input-streaming') {
    return (
      <AssistantMessage
        key={`${message.id}-ci-loading-${index}`}
        messageContentClassName={o.messageContentClassName ?? 'mt-1'}
        message={<Loader variant="text-shimmer" text="Thinking" />}
        assistantLogoSrc={o.assistantLogoSrc ?? '/aery_logo.webp'}
      />
    );
  }

  if (state === 'input-available') {
    const ideas = part.input.ideas;

    return (
      <div key={`${message.id}-ci-${index}`} className="mt-12 ml-11">
        <ChooseIdeaCarousel
          callId={callId}
          ideas={ideas}
          disabled={o.disabled}
        />
      </div>
    );
  }

  if (state === 'output-available') {
    return (
      <div key={`${message.id}-ci-out-${index}`} className="mt-2 ml-11">
        success
      </div>
    );
  }

  if (state === 'output-error') {
    return (
      <div key={`${message.id}-ci-error-${index}`} className="mt-2 ml-11">
        <div className="text-destructive text-sm">Error: {part.errorText}</div>
      </div>
    );
  }

  return null;
}
