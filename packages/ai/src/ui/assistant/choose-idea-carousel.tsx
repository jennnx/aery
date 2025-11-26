import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import { Card, CardContent, CardHeader } from '@aery/ui/components/card';
import { ShinyButton } from '@aery/ui/components/shiny-button';
import { AnimatePresence, motion } from '@aery/ui/lib/motion';
import { ChevronRight, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ChooseIdeaItem } from '../../tools/new-quiz/choose-idea';
import { slotAccentText, slotHoverBorder, slotIcons, slotLabels } from './choose-idea-shared';
import { IdeaDetailDialog } from './idea-detail-dialog';

type ChooseIdeaCarouselProps = {
  callId: string;
  ideas: Array<ChooseIdeaItem>;
  disabled?: boolean;
  onCreate?: (idea: ChooseIdeaItem) => void;
};

/**
 * A carousel component that displays quiz ideas in a stacked card layout with
 * natural playing-card-style animations.
 *
 * ## Animation Behavior:
 *
 * ### Forward Navigation (Next):
 * - Top card flings out to the left and exits
 * - Card underneath instantly visible, slides up to center position
 * - Background cards smoothly shift into their new positions
 *
 * ### Backward Navigation (Previous):
 * - Current card slides down to the "underneath" position
 * - Previous card flies in from the left (where it exited to)
 * - When wrapping around (e.g., card 1 → card 3), all cards on top fling out together
 *
 * ### Visual Design:
 * - Cards are stacked with visible corners peeking from bottom-right
 * - Each background card is slightly offset and rotated for depth
 * - Pagination dots above indicate current position
 * - Circular navigation buttons on the sides
 */
export function ChooseIdeaCarousel({ callId, ideas, disabled, onCreate }: ChooseIdeaCarouselProps) {
  const [index, setIndex] = useState<number>(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [page, setPage] = useState<number>(0);

  const active = ideas[index];

  /**
   * Navigate through the carousel in the specified direction.
   * Handles wrapping around from last to first (and vice versa).
   */
  const go = (dir: 1 | -1) => {
    setDirection(dir);
    setPage(p => p + 1);
    setIndex(i => {
      if (dir === 1) return (i + 1) % ideas.length;
      return (i - 1 + ideas.length) % ideas.length;
    });
  };

  // Track cards in front (for stacked background effect)
  const next1 = useMemo(
    () => (index + 1 < ideas.length ? ideas[index + 1] : undefined),
    [ideas, index]
  );
  const next2 = useMemo(
    () => (index + 2 < ideas.length ? ideas[index + 2] : undefined),
    [ideas, index]
  );

  // Track cards behind (for backwards "undo" animation)
  const prev1 = useMemo(() => (index - 1 >= 0 ? ideas[index - 1] : undefined), [ideas, index]);
  const prev2 = useMemo(() => (index - 2 >= 0 ? ideas[index - 2] : undefined), [ideas, index]);

  /**
   * Animation variants for the main active card.
   * - Forward (dir > 0): Card enters from underneath position, exits by flinging left
   * - Backward (dir < 0): Card enters from left (flying in), exits by sliding underneath
   */
  const variants = {
    enter: (dir: 1 | -1) => ({
      x: dir > 0 ? 16 : -280, // Forward: from underneath | Backward: from far left
      y: dir > 0 ? 12 : 0,
      rotate: dir > 0 ? 1 : -8,
      opacity: dir > 0 ? 1 : 0, // Forward: visible immediately | Backward: fade in
      scale: 0.98,
    }),
    center: { x: 0, y: 0, rotate: 0, opacity: 1, scale: 1 },
    exit: (dir: 1 | -1) => ({
      x: dir > 0 ? -280 : 16, // Forward: fling left | Backward: slide underneath
      y: dir > 0 ? 0 : 12,
      rotate: dir > 0 ? -8 : 1,
      opacity: dir > 0 ? 0 : 1, // Forward: fade out | Backward: stay visible
      scale: dir > 0 ? 0.98 : 0.98,
    }),
  } as const;

  const transition = {
    type: 'spring',
    stiffness: 250,
    damping: 20,
  } as const;

  if (!active) return null;

  return (
    <div className="relative mx-auto aspect-[3/4] w-full max-w-sm">
      {/* Backwards navigation: Previous cards that fling out when going back */}
      <AnimatePresence>
        {direction === -1 && prev2 && (
          <motion.div
            key={`${callId}-prev2-${page}`}
            className="pointer-events-none absolute inset-0 z-25"
            initial={{
              x: 8,
              y: 6,
              rotate: 3,
              scale: 0.96,
              opacity: 1,
            }}
            exit={{
              x: -320,
              rotate: -12,
              opacity: 0,
              scale: 0.94,
            }}
            transition={{
              type: 'spring',
              stiffness: 300,
              damping: 25,
            }}
          >
            <Card
              className={[
                'h-full w-full overflow-hidden',
                'outline-muted-foreground/10 flex flex-col outline',
                'border-border/60 ring-border/50 ring-1',
                'shadow-md',
                slotHoverBorder[prev2.ideaSlot],
              ].join(' ')}
            >
              <div className="bg-background/80 absolute inset-0" />
            </Card>
          </motion.div>
        )}
        {direction === -1 && prev1 && (
          <motion.div
            key={`${callId}-prev1-${page}`}
            className="pointer-events-none absolute inset-0 z-26"
            initial={{
              x: 4,
              y: 3,
              rotate: 1,
              scale: 0.98,
              opacity: 1,
            }}
            exit={{
              x: -300,
              rotate: -10,
              opacity: 0,
              scale: 0.96,
            }}
            transition={{
              type: 'spring',
              stiffness: 300,
              damping: 25,
            }}
          >
            <Card
              className={[
                'h-full w-full overflow-hidden',
                'outline-muted-foreground/10 flex flex-col outline',
                'border-border/60 ring-border/50 ring-1',
                'shadow-md',
                slotHoverBorder[prev1.ideaSlot],
              ].join(' ')}
            >
              <div className="bg-background/70 absolute inset-0" />
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Background cards: Create the stacked deck effect with peeking corners */}
      {next2 && (
        <div
          className={[
            'pointer-events-none absolute inset-0 z-0',
            'translate-x-8 translate-y-6 scale-[0.96] rotate-3',
            'transition-all duration-300 ease-out',
          ].join(' ')}
          aria-hidden="true"
        >
          <Card
            className={[
              'h-full w-full overflow-hidden',
              'outline-muted-foreground/10 flex flex-col outline',
              'border-border/60 ring-border/50 ring-1',
              'shadow-md',
              slotHoverBorder[next2.ideaSlot],
            ].join(' ')}
          >
            <div className="bg-background/80 absolute inset-0" />
          </Card>
        </div>
      )}

      {next1 && (
        <div
          className={[
            'pointer-events-none absolute inset-0 z-10',
            'translate-x-4 translate-y-3 scale-[0.98] rotate-1',
            'transition-all duration-300 ease-out',
          ].join(' ')}
          aria-hidden="true"
        >
          <Card
            className={[
              'h-full w-full overflow-hidden',
              'outline-muted-foreground/10 flex flex-col outline',
              'border-border/60 ring-border/50 ring-1',
              'shadow-md',
              slotHoverBorder[next1.ideaSlot],
            ].join(' ')}
          >
            <div className="bg-background/70 absolute inset-0" />
          </Card>
        </div>
      )}

      <AnimatePresence initial={false} custom={direction}>
        <motion.div
          key={`${callId}-active-${index}-${page}`}
          className="absolute inset-0 z-20"
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={transition}
        >
          <Card
            className={[
              'group h-full w-full overflow-hidden',
              'transition-all duration-300',
              'outline-muted-foreground/10 flex flex-col outline',
              'shadow-sm hover:-translate-y-1 hover:shadow-xl',
              'border-border/60 ring-border/50 ring-1',
              'bg-background',
              slotHoverBorder[active.ideaSlot],
            ].join(' ')}
          >
            <CardHeader className="space-y-2 p-4 pb-3 sm:space-y-4 sm:p-6 sm:pb-4">
              <div className="flex items-center justify-between">
                <Badge
                  variant="outline"
                  className={[
                    'border-border/60 flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase',
                    'sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[11px]',
                    slotAccentText[active.ideaSlot],
                  ].join(' ')}
                >
                  {(() => {
                    const Icon = slotIcons[active.ideaSlot];
                    return <Icon className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />;
                  })()}
                  {slotLabels[active.ideaSlot]}
                </Badge>
              </div>
              <div className="space-y-2 sm:space-y-3">
                <h3 className="line-clamp-2 text-base leading-tight font-semibold tracking-tight text-balance text-foreground transition-colors duration-200 sm:text-lg sm:leading-snug">
                  {active.ideaName}
                </h3>
                <p className="text-muted-foreground line-clamp-3 text-sm leading-relaxed text-pretty transition-colors duration-200 sm:line-clamp-4 sm:text-base">
                  {active.ideaOneLiner}
                </p>
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-end p-4 pt-0 sm:p-6 sm:pt-0">
              <div className="mt-2 flex flex-col gap-2 sm:mt-4 sm:gap-3">
                <ShinyButton
                  size="default"
                  className="group flex h-9 w-full items-center gap-2 rounded-xl text-sm font-medium sm:h-11"
                  onClick={() => {
                    if (onCreate) onCreate(active);
                    else console.log('Create quiz with idea:', active.ideaName);
                  }}
                  disabled={disabled}
                >
                  <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span className="mt-0.5">Create Quiz</span>
                </ShinyButton>
                <IdeaDetailDialog idea={active} onCreate={onCreate} disabled={disabled} />
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      {/* Navigation: Next button on the right */}
      <Button
        variant="outline"
        size="icon"
        className={[
          'absolute top-1/2 -right-24 z-30 -translate-y-1/2',
          'h-10 w-10 rounded-full',
          'bg-background shadow-md',
          'border-border/60',
          'hover:bg-primary hover:text-primary-foreground hover:border-primary',
          'transition-all duration-200',
          'hover:scale-110',
        ].join(' ')}
        aria-label="Next idea"
        onClick={() => go(1)}
        disabled={disabled}
      >
        <ChevronRight className="h-5 w-5" />
        <span className="sr-only">Next</span>
      </Button>

      {/* Pagination dots: Progress indicator above the carousel */}
      <div className="absolute -top-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5">
        {ideas.map((idea, i) => (
          <button
            key={idea.ideaName}
            type="button"
            onClick={() => {
              setDirection(i > index ? 1 : -1);
              setPage(p => p + 1);
              setIndex(i);
            }}
            disabled={disabled}
            className={[
              'h-1.5 w-1.5 rounded-full transition-all duration-200',
              i === index
                ? 'bg-primary w-4'
                : 'bg-muted-foreground/30 hover:bg-muted-foreground/50',
            ].join(' ')}
            aria-label={`Go to idea ${i + 1}`}
          >
            <span className="sr-only">Idea {i + 1}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
