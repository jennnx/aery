import type { ReactNode } from 'react';
import type { UIMessage, UITools, UIMessagePart } from 'ai';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { Loader } from '@aery/ui/components/loader';
import { Card, CardContent, CardHeader } from '@aery/ui/components/card';
import { Button } from '@aery/ui/components/button';
import { Badge } from '@aery/ui/components/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@aery/ui/components/dialog';
import { isChooseIdeaToolPart } from '../../tools/new-quiz/choose-idea';
import { Trophy, Sparkles, Lightbulb, type LucideIcon } from 'lucide-react';

// Subtle accent usage: text + slight hover border tint per slot
const slotAccentText: Record<ChooseIdeaItem['ideaSlot'], string> = {
  best: 'text-emerald-600 dark:text-emerald-400',
  runner_up: 'text-blue-600 dark:text-blue-400',
  creative: 'text-purple-600 dark:text-purple-400',
};

const slotHoverBorder: Record<ChooseIdeaItem['ideaSlot'], string> = {
  best: 'hover:border-emerald-300/60 dark:hover:border-emerald-800/50',
  runner_up: 'hover:border-blue-300/60 dark:hover:border-blue-800/50',
  creative: 'hover:border-purple-300/60 dark:hover:border-purple-800/50',
};

const slotLabels: Record<ChooseIdeaItem['ideaSlot'], string> = {
  best: 'Best Choice',
  runner_up: 'Runner Up',
  creative: 'Creative Pick',
};

const slotIcons: Record<ChooseIdeaItem['ideaSlot'], LucideIcon> = {
  best: Trophy,
  runner_up: Sparkles,
  creative: Lightbulb,
};

// Map slot to button hover background color
const slotHoverBg: Record<ChooseIdeaItem['ideaSlot'], string> = {
  best: 'hover:bg-emerald-50 dark:hover:bg-emerald-900/30',
  runner_up: 'hover:bg-blue-50 dark:hover:bg-blue-900/30',
  creative: 'hover:bg-purple-50 dark:hover:bg-purple-900/30',
};

// New: Map slot to button border color (slightly darker accent for outline)
const slotButtonBorder: Record<ChooseIdeaItem['ideaSlot'], string> = {
  best: 'border-emerald-300 dark:border-emerald-700',
  runner_up: 'border-blue-300 dark:border-blue-700',
  creative: 'border-purple-300 dark:border-purple-700',
};

const slotButtonHoverBorder: Record<ChooseIdeaItem['ideaSlot'], string> = {
  best: 'hover:border-emerald-400 dark:hover:border-emerald-500',
  runner_up: 'hover:border-blue-400 dark:hover:border-blue-500',
  creative: 'hover:border-purple-400 dark:hover:border-purple-500',
};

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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ideas.map((idea, i) => {
            const Icon = slotIcons[idea.ideaSlot];
            return (
              <Dialog key={`${callId}-dialog-${i}`}>
                <Card
                  key={`${callId}-idea-${i}`}
                  className={[
                    'group mx-auto w-full max-w-sm overflow-hidden',
                    'transition-all duration-300',
                    'outline-muted-foreground/10 flex aspect-[3/4] flex-col outline',
                    'shadow-sm hover:-translate-y-0.5 hover:shadow-lg',
                    'border-border/60 ring-border/50 ring-1',
                    slotHoverBorder[idea.ideaSlot],
                  ].join(' ')}
                >
                  <CardHeader className="space-y-2 p-5 pb-4">
                    <div className="flex items-center justify-between">
                      <Badge
                        variant="outline"
                        className={[
                          'border-border/60 flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
                          slotAccentText[idea.ideaSlot],
                        ].join(' ')}
                      >
                        <Icon className="mr-1 h-3 w-3" aria-hidden="true" />
                        {slotLabels[idea.ideaSlot]}
                      </Badge>
                    </div>
                    <div className="space-y-2">
                      <h3 className="line-clamp-2 text-base leading-tight font-semibold tracking-tight text-balance transition-colors duration-200">
                        {idea.ideaName}
                      </h3>
                      <p className="text-muted-foreground line-clamp-3 text-sm leading-relaxed text-pretty transition-colors duration-200">
                        {idea.ideaOneLiner}
                      </p>
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col justify-end p-5 pt-0">
                    <div className="mt-2 flex items-end">
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className={[
                            'text-foreground w-full justify-center border text-xs',
                            slotHoverBg[idea.ideaSlot],
                            slotButtonBorder[idea.ideaSlot],
                            slotButtonHoverBorder[idea.ideaSlot],
                            'transition-all duration-300 ease-in-out',
                            'hover:scale-[1.03]',
                          ].join(' ')}
                          disabled={o.disabled}
                        >
                          View Details
                        </Button>
                      </DialogTrigger>
                    </div>
                  </CardContent>
                </Card>

                <DialogContent className="transition-all duration-300 sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle className="leading-tight text-balance transition-colors duration-200">
                      {idea.ideaName}
                    </DialogTitle>
                    <DialogDescription className="text-pretty transition-colors duration-200">
                      {idea.ideaOneLiner}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <p className="text-sm leading-relaxed text-pretty transition-colors duration-200">
                      {idea.ideaFullDescription}
                    </p>
                    <div className="bg-secondary/40 rounded-md border p-3 text-xs leading-relaxed transition-colors duration-200">
                      <div className="text-foreground font-medium transition-colors duration-200">
                        Supporting stat
                      </div>
                      <div className="text-muted-foreground mt-1 transition-colors duration-200">
                        {idea.ideaSupportingStat.text}
                      </div>
                      {idea.ideaSupportingStat.source && (
                        <a
                          href={idea.ideaSupportingStat.source}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-muted-foreground hover:text-foreground mt-1 inline-flex items-center gap-1 underline decoration-dotted transition-colors duration-200"
                        >
                          Source
                        </a>
                      )}
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            );
          })}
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
        <div className="text-destructive text-sm">Error: {part.errorText}</div>
      </div>
    );
  }

  return null;
}
