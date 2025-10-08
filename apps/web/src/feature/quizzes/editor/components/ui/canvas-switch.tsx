import { Switch } from '@aery/ui/components/switch';
import type { ReactNode } from 'react';

interface CanvasSwitchProps {
  id?: string;
  label: ReactNode;
  description?: ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function CanvasSwitch({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
}: CanvasSwitchProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="space-y-1">
        <label htmlFor={id} className="text-sm font-medium text-slate-700">
          {label}
        </label>
        {description ? (
          <p className="text-xs text-slate-500">{description}</p>
        ) : null}
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
      />
    </div>
  );
}
