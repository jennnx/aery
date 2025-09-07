import { Card } from '@aery/ui/components/card';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@aery/ui/components/popover';
import { Label } from '@aery/ui/components/label';
import { cn } from '@aery/ui/lib/utils';
import { useMemo, useState } from 'react';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import type { QuizType } from '@aery/types';
import {
  QUIZ_TYPE_LABELS,
  QUIZ_TYPE_SHORT_LABELS,
  UNSUPPORTED_QUIZ_TYPES,
} from '@aery/types';
import {
  BarChart3,
  Stethoscope,
  Compass,
  CheckCircle2,
  Sparkles,
  Calculator,
  Clock,
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@aery/ui/components/tooltip';

//
// Component-local helpers
//

type OptionMeta = {
  title: string;
  shortTitle: string;
  description: string;
};

const OPTIONS: Record<QuizType, OptionMeta> = {
  'assessment-benchmark': {
    title: 'Assessment / Benchmark',
    shortTitle: 'Assessment',
    description: 'Score users against criteria and benchmark cohorts.',
  },
  diagnostic: {
    title: 'Diagnostic (Problem Finder)',
    shortTitle: 'Diagnostic',
    description: 'Identify issues and root causes from responses.',
  },
  'product-plan-matcher': {
    title: 'Product/Plan Matcher',
    shortTitle: 'Matcher',
    description: 'Recommend the best product or plan based on answers.',
  },
  eligibility: {
    title: 'Eligibility',
    shortTitle: 'Eligibility',
    description: 'Determine eligibility using rules and optional AI checks.',
  },
  'personality-quiz': {
    title: 'Personality Quiz',
    shortTitle: 'Personality',
    description: 'Categorize users into types using scoring/outcomes.',
  },
  'calculator-estimator': {
    title: 'Calculator / Estimator',
    shortTitle: 'Calculator',
    description: 'Estimate costs or values with numeric inputs.',
  },
};

const ICONS: Record<QuizType, React.ComponentType<{ className?: string }>> = {
  'assessment-benchmark': BarChart3,
  diagnostic: Stethoscope,
  'product-plan-matcher': Compass,
  eligibility: CheckCircle2,
  'personality-quiz': Sparkles,
  'calculator-estimator': Calculator,
};

function QuizTypeOption({
  type,
  active,
  disabled,
  meta,
  onPick,
}: {
  type: QuizType;
  active: boolean;
  disabled: boolean;
  meta: OptionMeta;
  onPick: (t: QuizType) => void;
}) {
  const Icon = ICONS[type];
  return (
    <TooltipProvider delayDuration={0}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            className={cn(
              'hover:bg-accent relative overflow-hidden rounded-md border p-3 text-left transition-colors',
              active && 'ring-primary ring-2',
              disabled && 'cursor-not-allowed opacity-50'
            )}
            onClick={() => {
              if (!disabled) onPick(type);
            }}
            aria-disabled={disabled}
          >
            {disabled && (
              <div className="absolute top-2 right-2">
                <Clock className="text-muted-foreground h-3 w-3" aria-hidden />
                <span className="sr-only">Coming soon</span>
              </div>
            )}
            <div className="mb-2 flex items-center gap-2">
              <Icon className="h-4 w-4" aria-hidden />
              <div className="text-sm font-medium">{meta.shortTitle}</div>
            </div>
            <div className="text-muted-foreground text-xs">
              {meta.description}
            </div>
          </button>
        </TooltipTrigger>
        {disabled && (
          <TooltipContent
            className="z-[10000]"
            side="top"
            align="center"
            sideOffset={8}
          >
            This quiz type is on our roadmap and will be supported soon.
          </TooltipContent>
        )}
      </Tooltip>
    </TooltipProvider>
  );
}

export function QuizTypeSelector({
  onRequestChange,
}: {
  onRequestChange: (next: QuizType) => void;
}) {
  const quizType = useQuizDraftStore(s => s.draft?.L?.quizType);
  const [open, setOpen] = useState(false);

  const onPick = (val: QuizType) => {
    setOpen(false);
    if (val && val !== quizType) onRequestChange(val);
  };

  const current = quizType ?? 'product-plan-matcher';
  const allTypes = useMemo(
    () => Object.keys(QUIZ_TYPE_LABELS) as Array<QuizType>,
    []
  );

  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium">Quiz Type</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Card
            role="button"
            tabIndex={0}
            className={cn(
              'hover:bg-accent flex cursor-pointer items-center justify-between gap-3 p-3'
            )}
          >
            <div className="flex items-center gap-2">
              {(() => {
                const Icon = ICONS[current];
                return <Icon className="h-4 w-4" aria-hidden />;
              })()}
              <div className="text-left">
                <div className="text-sm font-medium">
                  {QUIZ_TYPE_SHORT_LABELS[current]}
                </div>
                <div className="text-muted-foreground text-xs">
                  {OPTIONS[current].description}
                </div>
              </div>
            </div>
          </Card>
        </PopoverTrigger>
        <PopoverContent className="bg-background z-[9999] w-[520px] rounded-lg border p-3 shadow-xl">
          <div className="grid grid-cols-3 gap-2">
            {allTypes.map(type => (
              <QuizTypeOption
                key={type}
                type={type}
                active={type === current}
                disabled={UNSUPPORTED_QUIZ_TYPES.includes(type)}
                meta={OPTIONS[type]}
                onPick={onPick}
              />
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
