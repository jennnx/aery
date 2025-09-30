import type { ReactNode } from 'react';
import type { UIMessage, UITools, UIMessagePart } from 'ai';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { Loader } from '@aery/ui/components/loader';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import { Button } from '@aery/ui/components/button';
import { isChooseIdeaToolPart } from '../../tools/new-quiz/choose-idea';

export type AssistantChooseIdeaRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  disabled?: boolean;
  // Optional callback for when a user selects an idea. Wiring is out of scope for now.
  onChooseIdea?: (args: { toolCallId: string; idea: ChooseIdeaItem }) => void;
};

type ChooseIdeaItem = {
  ideaName: string;
  ideaOneLiner: string;
  ideaFullDescription: string;
  ideaSupportingStat: { text: string; source: string };
  ideaSlot: 'best' | 'runner_up' | 'creative';
};

function isChooseIdeaInput(x: unknown): x is Array<ChooseIdeaItem> {
  return Array.isArray(x);
}

function slotLabel(slot: ChooseIdeaItem['ideaSlot']): string {
  switch (slot) {
    case 'best':
      return 'Top pick';
    case 'runner_up':
      return 'Runner up';
    case 'creative':
      return 'Creative pick';
    default:
      return '';
  }
}

export function renderAssistantChooseIdeaToolPart<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
  part: UIMessagePart<never, TOOLS>,
  index: number,
  options?: AssistantChooseIdeaRenderOptions
): ReactNode {
  const choose = isChooseIdeaToolPart(part);
  if (!choose) return null;

  const o = options ?? {};
  const callId = (part as { toolCallId?: string }).toolCallId ?? `${index}`;
  const state = (part as { state?: string }).state;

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
    const ideas = isChooseIdeaInput((part as { input?: unknown }).input)
      ? ((part as { input?: unknown }).input as Array<ChooseIdeaItem>)
      : [];

    return (
      <div key={`${message.id}-ci-${index}`} className="ml-11">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ideas.map((idea, i) => (
            <Card key={`${callId}-idea-${i}`}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <CardTitle className="text-base">{idea.ideaName}</CardTitle>
                  <div className="text-muted-foreground text-xs whitespace-nowrap">
                    {slotLabel(idea.ideaSlot)}
                  </div>
                </div>
                <CardDescription className="mt-1">
                  {idea.ideaOneLiner}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed">
                  {idea.ideaFullDescription}
                </p>
                <div className="text-muted-foreground mt-3 text-xs">
                  <span className="font-medium">Stat:</span>{' '}
                  {idea.ideaSupportingStat.text}{' '}
                  {idea.ideaSupportingStat.source ? (
                    <a
                      className="underline"
                      href={idea.ideaSupportingStat.source}
                      target="_blank"
                      rel="noreferrer"
                    >
                      source
                    </a>
                  ) : null}
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  size="sm"
                  disabled={o.disabled}
                  onClick={() => o.onChooseIdea?.({ toolCallId: callId, idea })}
                >
                  Use this idea
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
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
        <div className="text-destructive text-sm">
          Error: {(part as { errorText?: string }).errorText}
        </div>
      </div>
    );
  }

  return null;
}
