import type { ReactNode } from 'react';
import { Select } from '@aery/ui/components/select';

interface Option<T extends string | number = string> {
  value: T;
  label: string;
}

interface CanvasSelectProps<T extends string | number = string> {
  label: ReactNode;
  description?: ReactNode;
  value: T;
  placeholder?: string;
  options: Array<Option<T>>;
  onValueChange: (value: T) => void;
  disabled?: boolean;
}

export function CanvasSelect<T extends string | number = string>({
  label,
  description,
  value,
  placeholder,
  options,
  onValueChange,
  disabled,
}: CanvasSelectProps<T>) {
  return (
    <div className="space-y-2">
      <div className="space-y-1">
        <div className="text-sm font-medium text-slate-700">{label}</div>
        {description ? (
          <div className="text-xs text-slate-500">{description}</div>
        ) : null}
      </div>
      <Select.Root
        value={String(value)}
        onValueChange={v => onValueChange(v as unknown as T)}
        disabled={disabled}
      >
        <Select.Trigger />
        <Select.Content>
          {placeholder ? (
            <Select.Item value="" disabled>
              {placeholder}
            </Select.Item>
          ) : null}
          {options.map(o => (
            <Select.Item key={String(o.value)} value={String(o.value)}>
              {o.label}
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Root>
    </div>
  );
}
