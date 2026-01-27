import { cn } from '@aery/ui/lib/utils';
import type { ComponentPropsWithoutRef, MouseEventHandler } from 'react';
import { forwardRef } from 'react';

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
  'group relative flex w-full items-center gap-3 rounded-xl border border-border/60 px-3 py-2.5 text-left text-sm transition-all duration-200',
  'sm:gap-4 sm:px-4 sm:py-3 sm:text-base',
  // Minimal surface and hover using theme variables
  'bg-background shadow-sm hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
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
      <div ref={ref} className={cn('flex w-full flex-col gap-2.5', className)} {...rest}>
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
                isSelected && 'border-primary ring-1 ring-primary bg-primary/5'
              )}
              onClick={handleClick(option)}
            >
              <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border border-border bg-muted/30 text-[10px] font-semibold text-muted-foreground transition-colors duration-200 group-hover:border-primary/50 group-hover:text-foreground group-data-[selected=true]:border-primary group-data-[selected=true]:bg-primary group-data-[selected=true]:text-primary-foreground sm:h-6 sm:w-6 sm:text-[10px]">
                {displayLetter}
              </span>
              <span className="flex-1 font-medium text-foreground/80 group-hover:text-foreground group-data-[selected=true]:text-foreground">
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
