import * as React from 'react';
import { Button } from './button';
import { cn } from '../lib/utils';

export type ChatOption = {
  id: string;
  label: string;
  letter?: string;
};

export interface ChatOptionsProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  options: ReadonlyArray<ChatOption>;
  selectedIds?: ReadonlyArray<string>;
  disabled?: boolean;
  orientation?: 'vertical' | 'grid';
  onSelect?: (option: ChatOption) => void;
}

const letterForIndex = (index: number): string => {
  // Excel-style base-26 sequence: A..Z, AA..AZ, BA...
  let n = index;
  let s = '';
  while (n >= 0) {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  }
  return s;
};

/**
 * ChatOptions renders a set of tappable answer options optimized for chat UIs.
 * It is keyboard‑accessible and works for both vertical lists and simple grids.
 */
const ChatOptions = React.forwardRef<HTMLDivElement, ChatOptionsProps>(
  (
    {
      options,
      selectedIds,
      disabled,
      orientation = 'vertical',
      className,
      onSelect,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={cn(
          orientation === 'grid'
            ? 'grid grid-cols-1 gap-3 sm:grid-cols-2'
            : 'flex flex-col gap-3',
          className
        )}
        style={{
          ...(props.style ?? {}),
          gap: 'calc(0.75rem * var(--quiz-space-scale, 1))',
        }}
        {...props}
      >
        {options.map((opt, idx) => {
          const isSelected = Array.isArray(selectedIds)
            ? selectedIds.includes(opt.id)
            : false;
          const letter = opt.letter ?? letterForIndex(idx);
          return (
            <Button
              key={opt.id}
              type="button"
              disabled={disabled}
              data-selected={isSelected}
              aria-pressed={isSelected}
              variant="outline"
              className={cn(
                'h-auto w-full justify-start rounded-xl px-4 py-3 text-left transition-transform duration-300 hover:scale-[1.02]',
                isSelected
                  ? 'bg-primary/10 text-foreground border-primary border-2 shadow-sm'
                  : 'border-border hover:bg-primary/10 hover:text-foreground hover:border-primary focus-visible:ring-primary focus-visible:ring-offset-background border-2 bg-transparent focus-visible:ring-2 focus-visible:ring-offset-2'
              )}
              onClick={() => onSelect?.(opt)}
            >
              <span
                className="text-primary mr-3 font-medium"
                style={{
                  fontSize: 'calc(0.875rem * var(--quiz-font-scale, 1))',
                }}
              >
                {letter}.
              </span>
              <span
                className="text-sm"
                style={{
                  fontSize: 'calc(0.875rem * var(--quiz-font-scale, 1))',
                }}
              >
                {opt.label}
              </span>
            </Button>
          );
        })}
      </div>
    );
  }
);

ChatOptions.displayName = 'ChatOptions';

export { ChatOptions };
