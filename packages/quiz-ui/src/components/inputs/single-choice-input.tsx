import type { ChatOption } from '@aery/ui/components/chat-options';
import * as React from 'react';
import type { QuestionRenderModel } from '../../models/question-render-model';
import { MultipleChoiceOptions } from '../multiple-choice-options';
import { InputContainer, InputFooter, NativeTextInput } from './shared';

function letterForIndex(index: number): string {
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (index < LETTERS.length) return LETTERS[index] ?? '';
  const first = Math.floor(index / LETTERS.length) - 1;
  const second = index % LETTERS.length;
  return `${letterForIndex(first)}${letterForIndex(second)}`;
}

type Props = {
  model: QuestionRenderModel;
  onPick: (opt: ChatOption) => void;
  onInputChange?: (value: string) => void;
  inputValue?: string;
  onSubmit?: (value?: string) => void;
  onSkip?: () => void;
  isLastQuestion?: boolean;
};

export function SingleChoiceInput({
  model,
  onPick,
  inputValue,
  onInputChange,
  onSubmit,
  onSkip,
  isLastQuestion,
}: Props) {
  const { options, disabled, preview } = model;
  const allowShortcuts = !model.disabled && !model.preview;

  // Custom input state
  const allowCustomInput = Boolean(model.allowTyping);
  const inputText = (inputValue ?? '').trim();
  const hasInput = inputText.length > 0;

  // Derived state
  const selectedIds = React.useMemo(() => {
    if (!options) return [];
    const fromOptions = options.filter(o => o.selected).map(o => o.id);
    return fromOptions;
  }, [options]);

  // If user has typed something, that effectively deselects the options visually (or vice versa),
  // but for the sake of the UI logic, we just show selection state.

  const canSubmit = hasInput || selectedIds.length > 0 || model.canSkip;

  const enrichedOptions = React.useMemo(
    () =>
      (options ?? []).map((opt, idx) => ({
        id: opt.id,
        label: opt.label,
        letter: letterForIndex(idx),
      })),
    [options]
  );

  const messageId = React.useId();

  // Keyboard shortcuts (A-Z)
  React.useEffect(() => {
    if (!allowShortcuts) return;

    // Create a map for quick lookup
    const letterToIndex: Record<string, number> = {};
    for (let i = 0; i < enrichedOptions.length; i++) {
      const option = enrichedOptions[i];
      if (!option) continue;
      const letter = option.letter.toUpperCase();
      // Only map single letters for simplicity of basic A-Z shortcuts
      if (letter.length === 1) {
        letterToIndex[letter] = i;
      }
    }

    const handler = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName.toLowerCase();
        const typing = tag === 'input' || tag === 'textarea' || target.isContentEditable;
        if (typing) return;
      }

      const key = e.key.toUpperCase();
      const idx = letterToIndex[key];

      if (idx !== undefined) {
        const opt = enrichedOptions[idx];
        if (opt) {
          e.preventDefault();
          // Simulate picking
          onPick({ id: opt.id, label: opt.label });
          // For single choice, we usually auto-submit
          if (!preview) {
            // We need to call submit via a timeout or directly?
            // The original composer called submit immediately.
            onSubmit?.();
          }
        }
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [allowShortcuts, enrichedOptions, onPick, onSubmit, preview]);

  // Enter key to submit if custom input is focused
  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSubmit && !disabled) {
        onSubmit?.();
      }
    }
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <MultipleChoiceOptions
        messageId={messageId}
        options={enrichedOptions}
        onOptionClick={opt => {
          onPick(opt);
          // Auto submit on click for single choice
          if (!preview) onSubmit?.();
        }}
        disabled={disabled}
        selectedOptionIds={selectedIds}
        className="w-full"
      />

      {allowCustomInput && (
        <InputContainer>
          <NativeTextInput
            value={inputValue ?? ''}
            onChange={e => onInputChange?.(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder={model.input?.placeholder ?? 'Type your answer here...'}
            readOnly={disabled}
          />
        </InputContainer>
      )}

      {/* 
        For Single Choice:
        - If options only: we don't strictly need an "OK" button because clicking an option auto-submits.
        - BUT, if there is a "Skip" option, we need a footer.
        - OR if there is a custom input, we need an "OK" button for that.
      */}
      {(model.canSkip || allowCustomInput) && (
        <InputFooter
          onSkip={onSkip}
          onSubmit={allowCustomInput ? onSubmit : undefined} // Only show OK if typing
          canSkip={model.canSkip}
          canSubmit={canSubmit}
          isLastQuestion={isLastQuestion}
          disabled={disabled}
          className={!allowCustomInput ? 'mt-[-1rem]' : ''} // Pull up if just skip button
        />
      )}
    </div>
  );
}
