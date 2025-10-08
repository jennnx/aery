import * as React from 'react';
import { Button } from '@aery/ui/components/button';
import { Plus } from 'lucide-react';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@aery/ui/components/input-group';
import { useAuthState } from '@/hooks/use-auth-state';
import { FieldSet, FieldTitle } from '@aery/ui/components/field';
import { useQuizDraftStore } from '../../hooks/use-quiz-draft-store';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@aery/ui/components/popover';
import { toast } from '@aery/ui/components/sonner';
import { FieldEditPopoverContent } from '../ui/field-edit-popover-content';
import {
  useEditorFieldEdit,
  type FieldEditTarget,
} from '../../hooks/use-editor-field-edit';
import type { Id } from '@aery/backend/_generated/dataModel';
import { Wand2 } from 'lucide-react';
import { getInstructionPlaceholderForTarget } from '../../lib/magic-placeholders';

type Option = {
  id: string;
  label: string;
};

type MagicInputGroupProps = {
  value: string;
  onChange: (value: string) => void;
  businessProfileId: Id<'businessProfiles'>;
  quizId: Id<'quizzes'>;
  target: FieldEditTarget;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
};

function MagicInputGroup({
  value,
  onChange,
  businessProfileId,
  quizId,
  target,
  placeholder,
  className,
  disabled,
}: MagicInputGroupProps) {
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
    <div className="group relative flex-1">
      <InputGroupInput
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${className ?? ''} placeholder:text-muted-foreground`}
        disabled={disabled}
      />

      {/* Magic wand button - styled like original MagicInput */}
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
            tokenLabel="0"
            instructionPlaceholder={instructionPlaceholder}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

type OptionsListContextValue = {
  questionId: string;
  options: Array<Option>;
  updateOptionLabel: (index: number, value: string) => void;
  removeOption: (index: number) => void;
  addOption: () => void;
};

const OptionsListContext = React.createContext<OptionsListContextValue | null>(
  null
);

function useOptionsListContext() {
  const context = React.useContext(OptionsListContext);
  if (!context) {
    throw new Error('OptionsList components must be used within OptionsList');
  }
  return context;
}

type OptionsListProps = {
  questionId: string;
  options: Array<Option>;
  children: React.ReactNode;
  title?: string;
};

export function OptionsList({
  questionId,
  options,
  children,
  title = 'Answer Options',
}: OptionsListProps) {
  const updateOptionLabel = useQuizDraftStore(s => s.updateOptionLabel);
  const removeOption = useQuizDraftStore(s => s.removeOption);
  const addOption = useQuizDraftStore(s => s.addOption);

  const contextValue: OptionsListContextValue = {
    questionId,
    options,
    updateOptionLabel: (index, value) =>
      updateOptionLabel(questionId, index, value),
    removeOption: index => removeOption(questionId, index),
    addOption: () => addOption(questionId),
  };

  return (
    <OptionsListContext.Provider value={contextValue}>
      <FieldSet>
        <FieldTitle>{title}</FieldTitle>
        <div className="space-y-2">{children}</div>
      </FieldSet>
    </OptionsListContext.Provider>
  );
}

type OptionListItemProps = {
  option: Option;
  index: number;
};

export function OptionListItem({ option, index }: OptionListItemProps) {
  const { options, updateOptionLabel, removeOption, questionId } =
    useOptionsListContext();
  const { activeBusinessProfileId } = useAuthState();
  const quizId = useQuizDraftStore(s => s.quizId);

  return (
    <InputGroup>
      {activeBusinessProfileId && quizId ? (
        <MagicInputGroup
          value={option.label}
          onChange={v => updateOptionLabel(index, v)}
          placeholder={`Option ${index + 1}`}
          businessProfileId={activeBusinessProfileId}
          quizId={quizId}
          target={{
            kind: 'option',
            questionId,
            optionIndex: index,
            field: 'label',
          }}
        />
      ) : (
        <InputGroupInput
          aria-label={`Option ${index + 1}`}
          value={option.label}
          onChange={e => updateOptionLabel(index, e.target.value)}
          placeholder={`Option ${index + 1}`}
        />
      )}

      {/* Delete button */}
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          aria-label="Remove option"
          title="Remove option"
          size="icon-xs"
          disabled={options.length <= 1}
          onClick={() => removeOption(index)}
        >
          <svg
            className="h-3 w-3"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}

type OptionListButtonProps = {
  children?: React.ReactNode;
  className?: string;
};

export function OptionListButton({
  children = 'Add Option',
  className,
}: OptionListButtonProps) {
  const { addOption } = useOptionsListContext();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={`w-full ${className || ''}`}
      onClick={addOption}
    >
      <Plus className="mr-2 h-4 w-4" />
      {children}
    </Button>
  );
}
