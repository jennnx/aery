import * as React from 'react';
import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef, MouseEventHandler } from 'react';

import { cn } from '@aery/ui/lib/utils';

type ChoiceOption = {
  id: string;
  label: string;
  letter: string;
};

type Props = Omit<ComponentPropsWithoutRef<'div'>, 'onClick'> & {
  messageId: string;
  options: ReadonlyArray<ChoiceOption>;
  disabled?: boolean;
  selectedOptionId?: string;
  selectedOptionIds?: ReadonlyArray<string>;
  onOptionClick: (option: ChoiceOption) => void;
};

const optionBaseClass = cn(
  'group relative flex w-full items-center gap-3 rounded-[var(--radius-xl)] border border-[var(--border)] px-3 py-2 text-left text-sm text-foreground/85 backdrop-blur-sm transition-colors duration-150',
  // Minimal surface and hover using theme variables
  'bg-[color-mix(in_oklab,var(--background)_98%,black_2%)] shadow-[0_1px_0_rgba(15,23,42,0.04)]',
  'hover:border-[color-mix(in_oklab,var(--chat-accent)_36%,var(--border)_64%)] hover:bg-[color-mix(in_oklab,var(--chat-accent)_6%,var(--background)_94%)] hover:text-foreground',
  'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--chat-accent)]',
  'disabled:cursor-not-allowed disabled:opacity-60'
);

export const MultipleChoiceOptions = forwardRef<HTMLDivElement, Props>(
  (
    {
      messageId,
      options,
      disabled,
      selectedOptionId,
      selectedOptionIds,
      className,
      onOptionClick,
      ...rest
    },
    ref
  ) => {
    const handleClick =
      (option: ChoiceOption): MouseEventHandler<HTMLButtonElement> =>
      event => {
        event.preventDefault();
        if (disabled) return;
        onOptionClick(option);
      };

    // Determine layout based on option text length
    // Default to 4x1 stacked layout, only use 2x2 grid if all options are short enough
    const shouldUseGridLayout = React.useMemo(() => {
      if (options.length !== 4) return false;

      // Consider options "short" if they're 25 characters or less
      const SHORT_THRESHOLD = 25;
      return options.every(option => option.label.length <= SHORT_THRESHOLD);
    }, [options]);

    return (
      <div
        ref={ref}
        className={cn(
          shouldUseGridLayout
            ? 'grid w-full [grid-template-columns:repeat(2,1fr)] gap-2.5'
            : 'flex w-full flex-col gap-2.5',
          className
        )}
        {...rest}
      >
        {options.map(option => {
          const displayLetter = option.letter.toUpperCase();
          const isSelected = selectedOptionIds
            ? selectedOptionIds.includes(option.id)
            : option.id === selectedOptionId;
          return (
            <button
              key={`${messageId}:${option.id}`}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              data-selected={isSelected}
              className={cn(
                optionBaseClass,
                'sm:px-3.5 sm:py-2.5',
                isSelected &&
                  'text-foreground border-[var(--chat-accent)] bg-[color-mix(in_oklab,var(--chat-accent)_10%,var(--background)_90%)]'
              )}
              onClick={handleClick(option)}
            >
              <span className="text-foreground/70 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-[var(--radius-lg)] border border-[var(--border)] bg-[color-mix(in_oklab,var(--background)_96%,white_4%)] text-[11px] font-semibold transition-colors duration-150 group-data-[selected=true]:border-[var(--chat-accent)] group-data-[selected=true]:bg-[var(--chat-accent)] group-data-[selected=true]:text-[var(--chat-accent-foreground)]">
                {displayLetter}
              </span>
              <span className="text-foreground/90 flex-1 text-[0.94rem] font-medium">
                {option.label}
              </span>
            </button>
          );
        })}
      </div>
    );
  }
);

MultipleChoiceOptions.displayName = 'MultipleChoiceOptions';
