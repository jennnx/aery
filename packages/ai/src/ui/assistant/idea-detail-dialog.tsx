import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@aery/ui/components/dialog';
import { Button } from '@aery/ui/components/button';
import { RainbowButton } from '@aery/ui/components/rainbow-button';
import { Badge } from '@aery/ui/components/badge';
import { Separator } from '@aery/ui/components/separator';
import { ArrowRight, TrendingUp, Sparkles } from 'lucide-react';
import type { ChooseIdeaItem } from './choose-idea-shared';
import {
  slotHoverBg,
  slotButtonBorder,
  slotButtonHoverBorder,
  slotAccentText,
  slotLabels,
  slotIcons,
} from './choose-idea-shared';

type IdeaDetailDialogProps = {
  idea: ChooseIdeaItem;
  disabled?: boolean;
};

/**
 * Dialog that displays the full details of a quiz idea, including
 * the full description and supporting statistics with sources.
 */
export function IdeaDetailDialog({ idea, disabled }: IdeaDetailDialogProps) {
  return (
    <Dialog>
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
          disabled={disabled}
        >
          View Details
        </Button>
      </DialogTrigger>

      <DialogContent className="gap-0 p-0 sm:max-w-xl">
        {/* Header Section */}
        <div className="space-y-4 p-8 pb-6">
          <Badge
            variant="outline"
            className={[
              'w-fit border-none px-3 py-1 text-xs font-medium',
              slotAccentText[idea.ideaSlot],
            ].join(' ')}
          >
            {(() => {
              const Icon = slotIcons[idea.ideaSlot];
              return <Icon className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />;
            })()}
            {slotLabels[idea.ideaSlot]}
          </Badge>

          <DialogHeader className="space-y-3 text-left">
            <DialogTitle className="text-2xl leading-tight font-semibold tracking-tight text-balance">
              {idea.ideaName}
            </DialogTitle>
            <DialogDescription className="text-base leading-relaxed text-pretty">
              {idea.ideaOneLiner}
            </DialogDescription>
          </DialogHeader>
        </div>

        <Separator className="bg-border/60" />

        {/* Content Section */}
        <div className="space-y-6 p-8 py-6">
          <div className="space-y-3">
            <h4 className="text-foreground/90 text-sm font-medium">
              Why this works
            </h4>
            <p className="text-muted-foreground text-sm leading-relaxed text-pretty">
              {idea.ideaFullDescription}
            </p>
          </div>

          {/* Stats Section */}
          <div className="bg-secondary/30 group border-border/50 hover:border-border/80 rounded-lg border p-4 transition-colors">
            <div className="flex items-start gap-3">
              <div className="bg-primary/10 mt-0.5 rounded-md p-2">
                <TrendingUp className="text-primary h-4 w-4" />
              </div>
              <div className="flex-1 space-y-2">
                <div className="text-foreground text-sm leading-snug font-medium">
                  {idea.ideaSupportingStat.text}
                </div>
                {idea.ideaSupportingStat.source && (
                  <a
                    href={idea.ideaSupportingStat.source}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs transition-colors"
                  >
                    View source
                    <ArrowRight className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <Separator className="bg-border/60" />

        {/* CTA Section */}
        <div className="bg-muted/30 flex items-center justify-between gap-4 p-8 pt-6">
          <div className="flex-1">
            <p className="text-muted-foreground text-sm">
              Ready to bring this quiz to life?
            </p>
          </div>
          <RainbowButton
            size="default"
            className="group flex items-center gap-2"
            disabled={disabled}
            onClick={() => {
              // TODO: Implement create quiz handler
              console.log('Create quiz with idea:', idea.ideaName);
            }}
          >
            <Sparkles className="h-4 w-4" />
            <span className="mt-1 font-normal">Create Quiz</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </RainbowButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}
