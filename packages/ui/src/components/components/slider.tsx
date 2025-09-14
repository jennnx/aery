'use client';

import * as React from 'react';
import { cn } from '@aery/ui/lib/utils';

export interface SimpleSliderProps
  extends Omit<React.ComponentProps<'input'>, 'onChange' | 'type' | 'value'> {
  value?: Array<number> | number;
  defaultValue?: number | number[];
  min?: number;
  max?: number;
  step?: number;
  onValueChange?: (values: Array<number>) => void;
  orientation?: 'horizontal' | 'vertical';
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

function Slider({
  className,
  value,
  defaultValue,
  min = 0,
  max = 100,
  step = 1,
  onValueChange,
  orientation = 'horizontal',
  ...props
}: SimpleSliderProps) {
  const isControlled = value !== undefined && value !== null;
  const current = isControlled
    ? (Array.isArray(value) ? (value[0] ?? min) : (value as number))
    : undefined;
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Number(e.target.value);
    onValueChange?.([Number.isFinite(v) ? v : min]);
  };

  return (
    <div
      data-slot="slider"
      className={cn(
        'relative flex items-center select-none',
        orientation === 'vertical' ? 'h-full min-h-44 w-auto' : 'w-full',
        className
      )}
    >
      <input
        data-slot="slider-input"
        type="range"
        {...(isControlled
          ? { value: (current ?? min) as number }
          : {
              defaultValue: Array.isArray(defaultValue)
                ? (defaultValue[0] ?? min)
                : (defaultValue ?? min),
            })}
        min={min}
        max={max}
        step={step}
        onChange={handleChange}
        className={cn(
          'cursor-pointer rounded-full accent-[var(--primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
          orientation === 'vertical'
            ? 'absolute top-1/2 left-1/2 h-1.5 w-full -translate-x-1/2 -translate-y-1/2 rotate-90'
            : 'h-1.5 w-full'
        )}
        {...props}
      />
    </div>
  );
}

export { Slider };
