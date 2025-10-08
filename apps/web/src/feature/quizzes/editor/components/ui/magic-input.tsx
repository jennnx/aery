import type { Id } from '@aery/backend/_generated/dataModel';
import { Input } from '@aery/ui/components/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@aery/ui/components/popover';
import { toast } from '@aery/ui/components/sonner';
import { Wand2 } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  type FieldEditTarget,
  useEditorFieldEdit,
} from '../../hooks/use-editor-field-edit';
import { getInstructionPlaceholderForTarget } from '../../lib/magic-placeholders';
import { FieldEditPopoverContent } from './field-edit-popover-content';

export type MagicInputProps = {
  value: string;
  onChange: (value: string) => void;
  businessProfileId: Id<'businessProfiles'>;
  quizId: Id<'quizzes'>;
  target: FieldEditTarget;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
};

export function MagicInput({
  value,
  onChange,
  businessProfileId,
  quizId,
  target,
  placeholder,
  className,
  disabled,
}: MagicInputProps) {
  const runFieldEdit = useEditorFieldEdit();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [instruction, setInstruction] = useState('');
  const prevRef = useRef<string | null>(null);

  const canSuggest = useMemo(() => !disabled, [disabled]);
  const [instructionPlaceholder] = useState(() =>
    getInstructionPlaceholderForTarget(target)
  );

  const handleGenerate = useCallback(async () => {
    if (!canSuggest || loading) return;
    setLoading(true);
    setSuggestion(null);
    try {
      const res = await runFieldEdit({
        businessProfileId,
        quizId,
        target,
        currentValue: value,
        instruction:
          instruction.trim() ||
          'Improve clarity and punch while staying concise.',
      });
      if (res.ok) {
        setSuggestion(res.value);
      } else {
        toast.info(res.message ?? 'No change');
      }
    } catch {
      toast.error('Failed to generate');
    } finally {
      setLoading(false);
    }
  }, [
    businessProfileId,
    quizId,
    target,
    value,
    canSuggest,
    loading,
    runFieldEdit,
    instruction,
  ]);

  const handleApply = useCallback(() => {
    if (!suggestion) return;
    prevRef.current = value;
    onChange(suggestion);
    setSuggestion(null);
    setOpen(false);
    toast.success('Applied', {
      action: {
        label: 'Undo',
        onClick: () => {
          if (prevRef.current != null) onChange(prevRef.current);
        },
      },
    });
  }, [suggestion, value, onChange]);

  const handleReject = useCallback(() => {
    setSuggestion(null);
    setOpen(false);
  }, []);

  return (
    <div className="group relative">
      <Input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${className ?? ''} placeholder:text-muted-foreground pr-12`}
        disabled={disabled}
      />

      {/* Trigger button styled as a small pill; icon consistency via Wand2 */}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <div className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 opacity-0 transition group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100">
            <button
              type="button"
              aria-label="AI edit"
              className="bg-muted/90 ring-primary/20 hover:ring-primary/40 flex h-6 w-6 items-center justify-center rounded-full text-xs opacity-90 shadow-sm ring-1 transition hover:opacity-100 disabled:opacity-40"
              disabled={!canSuggest}
              onClick={() => setOpen(o => !o)}
            >
              <Wand2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </PopoverTrigger>
        <PopoverContent className="w-[28rem] p-4" side="top" align="end">
          <FieldEditPopoverContent
            canSuggest={canSuggest}
            loading={loading}
            currentValue={value}
            suggestion={suggestion}
            instruction={instruction}
            onInstructionChange={setInstruction}
            onGenerate={handleGenerate}
            onApply={handleApply}
            onReject={handleReject}
            tokenLabel={'0'}
            instructionPlaceholder={instructionPlaceholder}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
