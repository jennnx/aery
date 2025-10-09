import { Field, FieldLabel } from '@aery/ui/components/field.tsx';
import { Select } from '@aery/ui/components/select.tsx';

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
    <Field className="max-w-xs">
      <FieldLabel className="text-sm font-medium">{label}</FieldLabel>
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
    </Field>
  );
}
