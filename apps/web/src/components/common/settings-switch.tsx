import { Label } from '@aery/ui/components/label';
import { Switch } from '@aery/ui/components/switch';

type SettingsSwitchProps = {
  id?: string;
  label: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  labelClassName?: string;
  switchClassName?: string;
  title?: string;
};

export default function SettingsSwitch({
  id,
  label,
  checked,
  defaultChecked,
  onCheckedChange,
  disabled,
  labelClassName,
  switchClassName,
  title,
}: SettingsSwitchProps) {
  const switchProps =
    typeof checked === 'boolean'
      ? { checked }
      : { defaultChecked: defaultChecked as boolean | undefined };

  return (
    <div className="flex items-center justify-between gap-3">
      <Label
        htmlFor={id}
        title={title}
        className={labelClassName ?? 'text-sm font-medium'}
      >
        {label}
      </Label>
      <Switch
        id={id}
        {...switchProps}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className={switchClassName}
      />
    </div>
  );
}
