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
  'group relative flex w-full items-center gap-3 rounded-md border border-[var(--border)] bg-card px-3 py-2 text-left text-sm text-foreground/80 shadow-[0_1px_0_rgba(15,23,42,0.04)] backdrop-blur-sm transition-colors duration-150',
  'hover:border-[color-mix(in_oklab,var(--chat-accent)_40%,var(--border)_60%)] hover:bg-[color-mix(in_oklab,var(--chat-accent)_6%,var(--background)_94%)] hover:text-foreground',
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

    return (
      <div
        ref={ref}
        className={cn(
          'grid w-full [grid-template-columns:repeat(auto-fit,minmax(12rem,1fr))] gap-2',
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
                  'text-foreground border-[var(--chat-accent)] bg-[color-mix(in_oklab,var(--chat-accent)_8%,var(--background)_92%)]'
              )}
              onClick={handleClick(option)}
            >
              <span className="bg-background text-foreground/70 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md border border-[var(--border)] text-xs font-medium transition-colors duration-150 group-data-[selected=true]:border-[var(--chat-accent)] group-data-[selected=true]:bg-[var(--chat-accent)] group-data-[selected=true]:text-[var(--chat-accent-foreground)]">
                {displayLetter}
              </span>
              <span className="text-foreground/90 flex-1 text-[0.95rem] font-medium">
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
