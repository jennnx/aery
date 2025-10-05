import { Label } from '@aery/ui/components/label';
import { Select } from '@aery/ui/components/select';

type DesignSelectOption = {
  value: string;
  label: string;
};

type DesignSelectProps = {
  label: string;
  value: string;
  options: ReadonlyArray<DesignSelectOption>;
  onValueChange: (value: string) => void;
  placeholder?: string;
};

export function DesignSelect({
  label,
  value,
  options,
  onValueChange,
  placeholder,
}: DesignSelectProps) {
  return (
    <div className="max-w-xs">
      <Label className="mb-1 block text-xs font-semibold tracking-[0.22em] text-slate-500 uppercase">
        {label}
      </Label>
      <Select.Root value={value} onValueChange={onValueChange}>
        <Select.Trigger>
          <span>{placeholder ?? 'Select...'}</span>
          <Select.Icon />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              {options.map(opt => (
                <Select.Item key={opt.value} value={opt.value}>
                  {opt.label}
                </Select.Item>
              ))}
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
