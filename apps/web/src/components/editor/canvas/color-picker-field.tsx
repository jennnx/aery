import { useEffect, useId, useMemo, useState } from 'react';
import { Label } from '@aery/ui/components/label';
import { Input } from '@aery/ui/components/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@aery/ui/components/popover';
import { HexColorPicker } from 'react-colorful';
import 'react-colorful/dist/index.css';

type ColorPickerFieldProps = {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  placeholder?: string;
};

function normalizeHex(input: string): string {
  const v = input.trim();
  if (!v) return v;
  return v.startsWith('#') ? v : `#${v}`;
}

function isValidHex(input: string): boolean {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(input);
}

export function ColorPickerField({
  label,
  value,
  onChange,
  placeholder,
}: ColorPickerFieldProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const previewColor = useMemo(
    () => (isValidHex(draft) ? draft : '#000000'),
    [draft]
  );

  return (
    <div>
      <Label htmlFor={id} className="mb-1 block text-[12px]">
        {label}
      </Label>
      <div className="flex items-center gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`${label} color`}
              aria-haspopup="dialog"
              aria-expanded={open}
              className="h-9 w-9 rounded-md border shadow-inner"
              style={{ backgroundColor: previewColor }}
            />
          </PopoverTrigger>
          <PopoverContent side="bottom" align="start" className="w-auto p-2">
            <HexColorPicker
              color={isValidHex(value) ? value : '#000000'}
              onChange={hex => {
                setDraft(hex);
                onChange(hex);
              }}
            />
          </PopoverContent>
        </Popover>
        <Input
          id={id}
          value={draft}
          placeholder={placeholder}
          onChange={e => {
            // Do not normalize during typing; allow partial input
            setDraft((e.target as HTMLInputElement).value);
          }}
          onBlur={e => {
            const next = normalizeHex((e.target as HTMLInputElement).value);
            setDraft(next);
            if (isValidHex(next)) onChange(next);
            else setDraft(value);
          }}
        />
      </div>
    </div>
  );
}

export default ColorPickerField;
