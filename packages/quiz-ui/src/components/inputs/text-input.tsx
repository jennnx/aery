import type * as React from 'react';
import type { QuestionRenderModel } from '../../models/question-render-model';
import { InputContainer, InputFooter, NativeTextInput } from './shared';

type Props = {
  model: QuestionRenderModel;
  onInputChange: (value: string) => void;
  inputValue?: string;
  onSubmit: (value?: string) => void;
  onSkip?: () => void;
  isLastQuestion?: boolean;
};

export function TextInput({
  model,
  onInputChange,
  inputValue,
  onSubmit,
  onSkip,
  isLastQuestion,
}: Props) {
  const { disabled } = model;

  // Validation logic reused from Composer
  const inputText = (inputValue ?? '').trim();
  let canSubmit = false;

  if (model.kind === 'number') {
    const num = Number(inputText);
    const hasNum = inputText.length > 0 && Number.isFinite(num);
    const min = model.input?.min;
    const max = model.input?.max;
    const integerOnly = model.input?.step === 1;
    const within =
      hasNum &&
      (min === undefined || num >= min) &&
      (max === undefined || num <= max) &&
      (!integerOnly || Number.isInteger(num));
    canSubmit = within || model.canSkip;
  } else {
    // Text / Email
    canSubmit = inputText.length > 0 || model.canSkip;
    // Note: Email regex validation happens in the parent/hooks typically, passing `error` prop?
    // For now we rely on simple non-empty.
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSubmit && !disabled) {
        onSubmit();
      }
    }
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <InputContainer>
        <NativeTextInput
          value={inputValue ?? ''}
          onChange={e => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={model.input?.placeholder ?? 'Type your answer...'}
          type={model.input?.type === 'email' ? 'text' : model.input?.type} // Use text for email to avoid browser popup, handle validation manually
          inputMode={
            model.input?.type === 'number'
              ? 'numeric'
              : model.input?.type === 'email'
                ? 'email'
                : 'text'
          }
          min={model.input?.min}
          max={model.input?.max}
          step={model.input?.step}
          readOnly={disabled}
          autoFocus={!disabled} // Auto focus for text inputs
        />
      </InputContainer>

      <InputFooter
        onSkip={onSkip}
        onSubmit={() => onSubmit()}
        canSkip={model.canSkip}
        canSubmit={canSubmit}
        isLastQuestion={isLastQuestion}
        disabled={disabled}
      />
    </div>
  );
}
