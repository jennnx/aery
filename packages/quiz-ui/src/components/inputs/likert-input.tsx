import { cn } from '@aery/ui/lib/utils';
import * as React from 'react';
import type { QuestionRenderModel } from '../../models/question-render-model';
import { InputFooter } from './shared';

type Props = {
  model: QuestionRenderModel;
  onInputChange: (value: string) => void;
  inputValue?: string;
  onSubmit: (value?: string) => void;
  onSkip?: () => void;
  isLastQuestion?: boolean;
};

export function LikertInput({
  model,
  onInputChange,
  inputValue,
  onSubmit,
  onSkip,
  isLastQuestion,
}: Props) {
  const { disabled, preview } = model;

  const min = model.scale?.min ?? 1;
  const max = model.scale?.max ?? 5;
  const left = model.scale?.leftLabel;
  const right = model.scale?.rightLabel;

  // Logic from Composer
  const total = Math.max(0, max - min + 1);
  const MaxTicks = 11;
  const tickCount = Math.min(MaxTicks, total);
  const step = tickCount > 1 ? (max - min) / (tickCount - 1) : 0;

  const values = React.useMemo(
    () => Array.from({ length: tickCount }, (_, i) => Math.round((min + i * step) * 100) / 100),
    [min, step, tickCount]
  );

  const currentValue = Number(inputValue);
  const hasValue = inputValue !== undefined && inputValue !== '' && !Number.isNaN(currentValue);

  const canSubmit = hasValue || model.canSkip;

  // Keyboard support (1-9)
  React.useEffect(() => {
    if (disabled || preview) return;
    const canUseShortcuts = min >= 1 && max <= 9 && Number.isInteger(min) && Number.isInteger(max);
    if (!canUseShortcuts) return;

    const handler = (e: KeyboardEvent) => {
      const digit = parseInt(e.key, 10);
      if (!Number.isNaN(digit) && digit >= min && digit <= max) {
        e.preventDefault();
        onInputChange(String(digit));
        // Auto submit
        onSubmit(String(digit));
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [disabled, preview, min, max, onInputChange, onSubmit]);

  return (
    <div className="flex w-full flex-col gap-8">
      <div className="flex w-full flex-col gap-4">
        {/* Scale Container */}
        <div className="relative flex w-full items-center justify-between gap-2 sm:gap-4">
          {/* Connecting Line */}

          <div className="absolute left-4 right-4 top-1/2 h-[2px] bg-border" />

          {values.map(v => {
            const isSelected = hasValue && currentValue === v;
            return (
              <button
                key={v}
                type="button"
                disabled={disabled}
                onClick={() => {
                  onInputChange(String(v));
                  if (!preview) onSubmit(String(v));
                }}
                className={cn(
                  'group relative flex h-12 w-12 items-center justify-center rounded-full border-2 bg-background transition-all duration-200 hover:scale-110',
                  isSelected
                    ? 'border-primary bg-primary text-primary-foreground scale-110 shadow-md ring-4 ring-primary/20'
                    : 'border-border text-foreground hover:border-primary/50'
                )}
              >
                <span className="text-lg font-semibold">{v}</span>
              </button>
            );
          })}
        </div>

        {/* Labels */}
        <div className="flex justify-between px-2 text-sm font-medium text-muted-foreground">
          <span>{left}</span>
          <span>{right}</span>
        </div>
      </div>

      {/* Footer only needed for skip basically, since selection auto-submits */}
      {model.canSkip && (
        <InputFooter
          onSkip={onSkip}
          onSubmit={undefined} // Hiding OK button as selection handles it
          canSkip={model.canSkip}
          canSubmit={canSubmit}
          isLastQuestion={isLastQuestion}
          disabled={disabled}
          className="mt-[-1rem]"
        />
      )}
    </div>
  );
}
