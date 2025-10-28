import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import type { PageEditPlan } from '@aery/backend/types';
import { Button } from '@aery/ui/components/button';
import { Popover, PopoverContent, PopoverTrigger } from '@aery/ui/components/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@aery/ui/components/tooltip';
import { useAction, useQuery } from 'convex/react';
import { Wand2 } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useQuizDraftStore } from '../../hooks/use-quiz-draft-store';
import { applyPageEditPlan } from '../../lib/apply-page-edit-plan';
import { FieldEditPopoverContent } from './field-edit-popover-content';
import { PagePlanPreview } from './page-plan-preview';

interface PageMagicEditButtonProps {
  label: string;
  tooltip: string;
  businessProfileId: Id<'businessProfiles'>;
  quizId: Id<'quizzes'>;
  questionId: string;
  questionTitle: string;
}

export function PageMagicEditButton({
  label,
  tooltip,
  businessProfileId,
  quizId,
  questionId,
}: PageMagicEditButtonProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [plan, setPlan] = useState<PageEditPlan | null>(null);
  const [instruction, setInstruction] = useState('');
  const prevRef = useRef<string | null>(null);

  const canSuggest = useMemo(() => true, []);
  const currentValue = useMemo(() => '', []);
  const generatePageEditPlan = useAction(api.quizzes.editor.actions.generatePageEditPlan);

  // Usage gating: Page Magic Edit requires 1 credit; prevent popover when blocked
  const usageStatus = useQuery(api.billing.usage.domains.queries.getMagicEditUsageStatus, {
    kind: 'page',
  });
  const blocked = usageStatus?.canGenerate === false;

  // Build current context for preview from store
  const draft = useQuizDraftStore(s => s.draft);
  const currentForPreview = useMemo(() => {
    const q = Array.isArray(draft?.Q) ? draft.Q.find(x => x?.id === questionId) : undefined;
    if (!q) return {};
    const options =
      (q.type === 'single' || q.type === 'multi') && Array.isArray(q.options)
        ? q.options.map((o: { label: string }, i: number) => ({
            index: i,
            label: o?.label ?? '',
          }))
        : undefined;
    const base: Record<string, unknown> = {
      type: q.type,
      prompt: q.prompt ?? undefined,
      hintText: q.hintText ?? undefined,
      options,
    };
    if (q.type === 'multi') {
      base.multi = {
        minSelections: q.validation?.minSelections,
        maxSelections: q.validation?.maxSelections,
      };
    }
    if (q.type === 'likert') {
      base.likert = {
        min: q.validation?.min,
        max: q.validation?.max,
        leftLabel: q.leftLabel,
        rightLabel: q.rightLabel,
      };
    }
    if (q.type === 'text') {
      base.text = {
        minLength: q.validation?.minLength,
        maxLength: q.validation?.maxLength,
      };
    }
    if (q.type === 'number') {
      base.number = {
        minValue: q.validation?.minValue,
        maxValue: q.validation?.maxValue,
        integer: q.validation?.integer,
      };
    }
    return base;
  }, [draft, questionId]);

  const handleGenerate = useCallback(async () => {
    if (!canSuggest || loading) return;
    setLoading(true);
    setSuggestion(null);
    try {
      const res = await generatePageEditPlan({
        businessProfileId,
        quizId,
        target: { kind: 'question', questionId },
        instruction: instruction.trim() || 'Tighten copy and improve UX.',
        idempotencyKey: crypto.randomUUID(),
      });
      if (res.ok) {
        setPlan(res.plan);
        setSuggestion(null);
      } else {
        toast.info(res.message ?? res.code);
      }
    } catch {
      toast.error('Failed to generate');
    } finally {
      setLoading(false);
    }
  }, [
    businessProfileId,
    quizId,
    questionId,
    canSuggest,
    loading,
    instruction,
    generatePageEditPlan,
  ]);

  const handleApply = useCallback(() => {
    if (!plan) return;
    prevRef.current = currentValue;

    // Apply the plan using our utility function
    applyPageEditPlan(plan);

    setSuggestion(null);
    setPlan(null);
    setOpen(false);
    toast.success('Applied');
  }, [plan, currentValue]);

  const handleReject = useCallback(() => {
    setSuggestion(null);
    setOpen(false);
  }, []);

  return (
    <TooltipProvider>
      <Popover open={open} onOpenChange={setOpen}>
        <Tooltip delayDuration={300}>
          <TooltipTrigger asChild={true}>
            <PopoverTrigger asChild={true}>
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => setOpen(true)}
                disabled={blocked}
              >
                <Wand2 className="h-4 w-4" />
                {label}
              </Button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent>
            <p>{blocked && usageStatus?.message ? usageStatus.message : tooltip}</p>
          </TooltipContent>
        </Tooltip>
        <PopoverContent className="w-[28rem] p-4" side="bottom" align="end">
          {plan ? (
            <div className="space-y-3">
              <PagePlanPreview current={currentForPreview} plan={plan} />
              <div className="flex gap-2">
                <Button size="sm" onClick={handleApply}>
                  Apply
                </Button>
                <Button size="sm" variant="outline" onClick={handleReject}>
                  Reject
                </Button>
              </div>
            </div>
          ) : (
            <FieldEditPopoverContent
              canSuggest={canSuggest}
              loading={loading}
              currentValue={currentValue}
              suggestion={suggestion}
              instruction={instruction}
              onInstructionChange={setInstruction}
              onGenerate={handleGenerate}
              onApply={handleApply}
              onReject={handleReject}
              tokenLabel="1"
              instructionPlaceholder={
                'e.g. Make this question more engaging, adjust tone to be friendlier'
              }
              subtitle="Change anything on this entire page"
            />
          )}
        </PopoverContent>
      </Popover>
    </TooltipProvider>
  );
}
