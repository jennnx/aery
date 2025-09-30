import type { ReactNode } from 'react';
import type { UIMessage, UITools, UIMessagePart } from 'ai';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { Loader } from '@aery/ui/components/loader';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import { Button } from '@aery/ui/components/button';
import { Badge } from '@aery/ui/components/badge';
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
      return 'Best choice';
    case 'runner_up':
      return 'Runner-up';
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
            <Card key={`${callId}-idea-${i}`} className="relative">
              <div className="absolute top-2 left-2">
                <Badge
                  variant="secondary"
                  className="rounded-full px-2.5 py-0.5 text-xs"
                >
                  {slotLabel(idea.ideaSlot)}
                </Badge>
              </div>
              <CardHeader className="pt-10">
                <CardTitle className="text-base">{idea.ideaName}</CardTitle>
              </CardHeader>
              <CardContent>{idea.ideaOneLiner}</CardContent>
              <CardFooter>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-muted-foreground"
                >
                  View details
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
