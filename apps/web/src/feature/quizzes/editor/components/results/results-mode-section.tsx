import { coerceResultsMode, type ResultsMode } from '@aery/types';
import { Badge } from '@aery/ui/components/badge';
import { Field, FieldDescription, FieldLabel } from '@aery/ui/components/field';
import { Tabs, TabsList, TabsTrigger } from '@aery/ui/components/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@aery/ui/components/tooltip';
import { cn } from '@aery/ui/lib/utils';
import { Info, Sparkles, Zap } from 'lucide-react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { CanvasSection } from '../ui/canvas-section';

const MODE_OPTIONS = [
  {
    value: 'full' as const,
    label: 'Rich',
    description: 'Comprehensive results with scores, highlights, and more',
    icon: Sparkles,
    isDefault: true,
  },
  {
    value: 'simple' as const,
    label: 'Fast',
    description: 'Quick results with CTAs and resource links only',
    icon: Zap,
    isDefault: false,
  },
];

export function ResultsModeSection() {
  const storedMode = useQuizDraftStore(s => s.draft?.results?.mode);
  const setResultsMode = useQuizDraftStore(s => s.setResultsMode);
  const mode = coerceResultsMode(storedMode);

  return (
    <CanvasSection title="Results Mode" subtitle="Choose how detailed your results should be">
      <Field className="space-y-3">
        <div className="flex items-center gap-2">
          <FieldLabel className="text-sm font-semibold">Mode</FieldLabel>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className="text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <Info className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" className="max-w-xs p-3">
                <div className="space-y-2 text-sm">
                  <p>
                    <strong>Rich mode</strong> generates comprehensive results using all available
                    blocks (scores, highlights, product recommendations, etc.) and can reference
                    your uploaded documents and images.
                  </p>
                  <p>
                    <strong>Fast mode</strong> generates concise, action-focused results using only
                    CTAs and resource links. Best for quick lead capture flows where speed matters
                    most.
                  </p>
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <Tabs
          value={mode}
          onValueChange={(value: string) => setResultsMode(value as ResultsMode)}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2 h-auto p-1">
            {MODE_OPTIONS.map(option => {
              const Icon = option.icon;
              const isSelected = mode === option.value;
              return (
                <TabsTrigger
                  key={option.value}
                  value={option.value}
                  className={cn(
                    'flex items-center gap-2 px-4 py-3 rounded-md transition-all',
                    'data-[state=active]:bg-white data-[state=active]:shadow-sm',
                    'data-[state=inactive]:hover:bg-slate-50'
                  )}
                >
                  <Icon
                    className={cn('h-4 w-4', isSelected ? 'text-indigo-600' : 'text-slate-500')}
                  />
                  <span className="font-medium">{option.label}</span>
                  {option.isDefault && (
                    <Badge
                      variant="secondary"
                      className="ml-1 text-xs px-1.5 py-0 h-5 bg-indigo-50 text-indigo-700 border-indigo-200"
                    >
                      Default
                    </Badge>
                  )}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
        <FieldDescription className="text-slate-500">
          {mode === 'full'
            ? 'Rich mode provides detailed, personalized results with multiple content types.'
            : 'Fast mode generates quick, action-focused results. Knowledge base (documents & images) is not used in this mode.'}
        </FieldDescription>
      </Field>
    </CanvasSection>
  );
}
