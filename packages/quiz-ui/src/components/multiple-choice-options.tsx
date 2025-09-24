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
  onOptionClick: (optionId: string) => void;
};

const optionBaseClass =
  'flex items-center gap-2 rounded-full border border-border/60 bg-muted/50 px-4 py-2 text-sm text-foreground/80 transition-colors duration-200 hover:border-primary/70 hover:bg-primary/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

export const MultipleChoiceOptions = forwardRef<HTMLDivElement, Props>(
  (
    {
      messageId,
      options,
      disabled,
      selectedOptionId,
      className,
      onOptionClick,
      ...rest
    },
    ref
  ) => {
    const handleClick =
      (optionId: string): MouseEventHandler<HTMLButtonElement> =>
      event => {
        event.preventDefault();
        if (disabled) return;
        onOptionClick(optionId);
      };

    return (
      <div
        ref={ref}
        className={cn('flex flex-wrap gap-3', className)}
        {...rest}
      >
        {options.map(option => {
          const displayLetter = option.letter.toUpperCase();
          const isSelected = option.id === selectedOptionId;
          return (
            <button
              key={`${messageId}:${option.id}`}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              data-selected={isSelected}
              className={cn(
                optionBaseClass,
                isSelected &&
                  'border-primary bg-primary/10 text-foreground shadow-sm'
              )}
              onClick={handleClick(option.id)}
            >
              <span className="text-foreground font-semibold">
                {displayLetter}.
              </span>
              <span className="text-foreground/80 flex items-center gap-2">
                <span>{option.label}</span>
              </span>
            </button>
          );
        })}
      </div>
    );
  }
);

MultipleChoiceOptions.displayName = 'MultipleChoiceOptions';
