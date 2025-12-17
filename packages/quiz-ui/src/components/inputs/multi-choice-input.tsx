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
  onToggle: (opt: ChatOption) => void;
  onInputChange?: (value: string) => void;
  inputValue?: string;
  onSubmit?: (value?: string) => void;
  onSkip?: () => void;
  isLastQuestion?: boolean;
};

export function MultiChoiceInput({
  model,
  onToggle,
  onInputChange,
  inputValue,
  onSubmit,
  onSkip,
  isLastQuestion,
}: Props) {
  const { options, disabled } = model;
  const allowShortcuts = !model.disabled && !model.preview;

  // Custom input state
  const allowCustomInput = Boolean(model.allowTyping);
  const inputText = (inputValue ?? '').trim();
  const hasInput = inputText.length > 0;

  // Derived state
  const selectedIds = React.useMemo(() => {
    if (!options) return [];
    return options.filter(o => o.selected).map(o => o.id);
  }, [options]);

  // For multi choice, canSubmit depends on logic in model (usually > 0 selections or custom input)
  // But we re-calculate locally for immediate UI feedback if needed, although model.canSubmit is robust.
  // We'll trust model.canSubmit mostly, but OR it with local input check for responsiveness.
  const canSubmit = Boolean(model.canSubmit) || (allowCustomInput && hasInput);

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

    const letterToIndex: Record<string, number> = {};
    for (let i = 0; i < enrichedOptions.length; i++) {
      const option = enrichedOptions[i];
      if (!option) continue;
      const letter = option.letter.toUpperCase();
      if (letter.length === 1) {
        letterToIndex[letter] = i;
      }
    }

    const handler = (e: KeyboardEvent) => {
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
          onToggle({ id: opt.id, label: opt.label });
        }
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [allowShortcuts, enrichedOptions, onToggle]);

  // Global Enter to submit
  React.useEffect(() => {
    if (disabled || !canSubmit) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        // Avoid if user is in a textarea or input, unless it's with modifier?
        // Actually user said explicitly "Pressing enter... should proceed".
        // We should be careful not to conflict with the custom input's own Enter handler if focused.
        // The custom input handler has e.stopPropagation() ideally, or we check target.
        const target = e.target as HTMLElement;
        const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';

        // If focused on the custom text input, THAT input handles the Enter event (line 131).
        // So we only handle it here if NOT focusing an input, OR if we want to support it globally?
        // Line 131 handles custom input Enter.
        if (isInput) return;

        e.preventDefault();
        onSubmit?.();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [disabled, canSubmit, onSubmit]);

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
        onOptionClick={opt => onToggle(opt)}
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

      {/* Always show OK button for multi-choice */}
      <InputFooter
        onSkip={onSkip}
        onSubmit={onSubmit}
        canSkip={model.canSkip}
        canSubmit={canSubmit}
        isLastQuestion={isLastQuestion}
        disabled={disabled}
      />
    </div>
  );
}
