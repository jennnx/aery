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
  'group relative flex w-full items-center gap-3 rounded-2xl border border-border/40 bg-card/70 px-4 py-3 text-left text-sm text-foreground/80 shadow-[0px_1px_0px_rgba(15,23,42,0.04)] backdrop-blur transition-all duration-200',
  'hover:border-primary/60 hover:bg-primary/5 hover:text-foreground hover:shadow-[0px_6px_16px_rgba(15,23,42,0.08)]',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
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
          'grid w-full [grid-template-columns:repeat(auto-fit,minmax(12rem,1fr))] gap-3',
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
                'sm:px-5 sm:py-4',
                isSelected &&
                  'border-primary/70 bg-primary/10 text-foreground shadow-[0px_10px_24px_rgba(17,25,40,0.12)]'
              )}
              onClick={handleClick(option)}
            >
              <span className="border-border/40 bg-background/80 text-foreground/80 group-data-[selected=true]:border-primary/60 group-data-[selected=true]:bg-primary flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border text-sm font-semibold transition-colors duration-200">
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
