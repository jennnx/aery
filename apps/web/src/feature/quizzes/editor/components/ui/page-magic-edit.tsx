import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { Button } from '@aery/ui/components/button.tsx';
import { Popover, PopoverContent, PopoverTrigger } from '@aery/ui/components/popover.tsx';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@aery/ui/components/tooltip.tsx';
import { useAction } from 'convex/react';
import { Wand2 } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useQuizDraftStore } from '../../hooks/use-quiz-draft-store';
import { FieldEditPopoverContent } from './field-edit-popover-content.tsx';
import { PagePlanPreview } from './page-plan-preview.tsx';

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
  questionTitle,
}: PageMagicEditButtonProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [plan, setPlan] = useState<any | null>(null);
  const [instruction, setInstruction] = useState('');
  const prevRef = useRef<string | null>(null);

  const canSuggest = useMemo(() => true, []);
  const currentValue = useMemo(() => '', []);
  const generatePageEditPlan = useAction(api.quizzes.editor.actions.generatePageEditPlan);

  // Build current context for preview from store
  const draft = useQuizDraftStore(s => s.draft);
  const currentForPreview = useMemo(() => {
    const q = Array.isArray(draft?.Q)
      ? (draft?.Q as Array<any>).find(x => x?.id === questionId)
      : undefined;
    if (!q) return {};
    const options = Array.isArray(q.options)
      ? q.options.map((o: { label?: string }, i: number) => ({
          index: i,
          label: o?.label ?? '',
        }))
      : undefined;
    const base: any = {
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

    // Apply question changes
    if (plan.kind === 'question') {
      const qid = plan.questionId as string;
      const actions = useQuizDraftStore.getState();
      const ch = plan.changes ?? {};
      if (ch.type) actions.updateQuestionType(qid, ch.type);
      if (typeof ch.prompt === 'string') actions.updatePrompt(qid, ch.prompt);
      if (ch.hintText !== undefined) actions.setHintText(qid, ch.hintText ?? null);
      if (Array.isArray(ch.optionsReplace) && ch.optionsReplace.length > 0) {
        // Replace the entire options list: remove all then add in order
        const actions = useQuizDraftStore.getState();
        const existing = Array.isArray(draft?.Q)
          ? ((draft?.Q as Array<any>).find(x => x?.id === qid)?.options ?? [])
          : [];
        for (let i = existing.length - 1; i >= 0; i--) actions.removeOption(qid, i);
        (ch.optionsReplace as string[]).forEach((label: string) => actions.addOption(qid, label));
      } else if (Array.isArray(ch.options)) {
        // Apply inserts/removes first to keep indices stable, then sets
        ch.options
          .filter((op: any) => op.op === 'insert')
          .sort((a: any, b: any) => a.index - b.index)
          .forEach((op: any) => {
            // For MVP insert by appending when index >= current length, otherwise
            // append then swap labels into place via subsequent set operations.
            actions.addOption(qid, op.label);
          });
        ch.options
          .filter((op: any) => op.op === 'remove')
          .sort((a: any, b: any) => b.index - a.index)
          .forEach((op: any) => actions.removeOption(qid, op.index));
        ch.options
          .filter((op: any) => op.op === 'set')
          .forEach((op: any) => actions.updateOptionLabel(qid, op.index, op.label));
      }
      if (ch.multi) {
        if (typeof ch.multi.minSelections === 'number')
          actions.setMinSelections(qid, ch.multi.minSelections);
        if (typeof ch.multi.maxSelections === 'number')
          actions.setMaxSelections(qid, ch.multi.maxSelections);
      }
      if (ch.likert) {
        if (typeof ch.likert.min === 'number') actions.setLikertMin(qid, ch.likert.min);
        if (typeof ch.likert.max === 'number') actions.setLikertMax(qid, ch.likert.max);
        if (typeof ch.likert.leftLabel === 'string')
          actions.setLikertLeftLabel(qid, ch.likert.leftLabel);
        if (typeof ch.likert.rightLabel === 'string')
          actions.setLikertRightLabel(qid, ch.likert.rightLabel);
      }
      if (ch.text) {
        if (typeof ch.text.minLength === 'number') actions.setTextMinLength(qid, ch.text.minLength);
        if (typeof ch.text.maxLength === 'number') actions.setTextMaxLength(qid, ch.text.maxLength);
      }
      if (ch.number) {
        if (typeof ch.number.minValue === 'number')
          actions.setNumberMinValue(qid, ch.number.minValue);
        if (typeof ch.number.maxValue === 'number')
          actions.setNumberMaxValue(qid, ch.number.maxValue);
        if (typeof ch.number.integer === 'boolean')
          actions.setNumberInteger(qid, ch.number.integer);
      }
    }

    if (plan.kind === 'welcome') {
      // TODO: implement when welcome editor wiring is present in the UI
    }

    setSuggestion(null);
    setPlan(null);
    setOpen(false);
    toast.success('Applied');
  }, [plan, currentValue, draft?.Q]);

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
              <Button variant="outline" size="sm" className="gap-2" onClick={() => setOpen(true)}>
                <Wand2 className="h-4 w-4" />
                {label}
              </Button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent>
            <p>{tooltip}</p>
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
