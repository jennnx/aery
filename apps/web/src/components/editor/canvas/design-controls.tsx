import { Label } from '@aery/ui/components/label';
import { Select } from '@aery/ui/components/select';
import { Slider } from '@aery/ui/components/slider';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { ColorPickerField } from './color-picker-field';
import { LogoControls } from './logo-controls';
import { SPACE_MAX, SPACE_MIN } from '@aery/types';

const FONT_OPTIONS = [
  {
    key: 'inter',
    label: 'Inter (Default)',
    value:
      'Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"',
  },
  {
    key: 'system',
    label: 'System UI',
    value:
      'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"',
  },
  {
    key: 'serif',
    label: 'Serif',
    value: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  },
  {
    key: 'mono',
    label: 'Monospace',
    value:
      'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
  },
];

function resolveFontKey(current: string | undefined): string {
  if (!current) return 'inter';
  const found = FONT_OPTIONS.find(opt => opt.value === current);
  return found ? found.key : 'custom';
}

export default function DesignControls() {
  const theme = useQuizDraftStore(s => s.draft?.C?.theme);
  const setTheme = useQuizDraftStore(s => s.setTheme);
  const setPrimary = useQuizDraftStore(s => s.setThemePrimary);
  const setText = useQuizDraftStore(s => s.setThemeText);
  const setBackground = useQuizDraftStore(s => s.setThemeBackground);
  const setFontFamily = useQuizDraftStore(s => s.setThemeFontFamily);
  const setFontScale = useQuizDraftStore(s => s.setThemeFontScale);
  const setSpaceScale = useQuizDraftStore(s => s.setThemeSpaceScale);
  const setRadius = useQuizDraftStore(s => s.setThemeRadius);

  if (!theme) return null;

  const fontKey = resolveFontKey(theme.fontFamily);
  const fontLabel =
    FONT_OPTIONS.find(o => o.key === fontKey)?.label ?? 'Custom';

  const textSizeKey: 'sm' | 'md' | 'lg' | 'xl' = (
    typeof theme.fontScale === 'number' ? 'md' : theme.fontScale
  ) as 'sm' | 'md' | 'lg' | 'xl';
  const textSizeLabelMap: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
    sm: 'Tiny',
    md: 'Default',
    lg: 'Large',
    xl: 'Huge',
  };
  const textSizeLabel = textSizeLabelMap[textSizeKey];

  const radiusKey: 'sm' | 'md' | 'lg' = (
    typeof theme.radius === 'number' ? 'md' : theme.radius
  ) as 'sm' | 'md' | 'lg';
  const radiusLabelMap: Record<'sm' | 'md' | 'lg', string> = {
    sm: 'Subtle',
    md: 'Medium',
    lg: 'Rounded',
  };
  const radiusLabel = radiusLabelMap[radiusKey];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="mb-2 text-sm font-semibold text-slate-700">
          Brand Logo
        </div>
        <div className="grid grid-cols-1 gap-3">
          <LogoControls />
        </div>
      </div>
      <div>
        <div className="mb-2 text-sm font-semibold text-slate-700">Colors</div>
        <div className="grid grid-cols-2 gap-4">
          <ColorPickerField
            label="Background"
            value={theme.backgroundColor}
            placeholder="#RRGGBB"
            onChange={hex => setBackground(hex)}
          />
          <ColorPickerField
            label="Text"
            value={theme.textColor}
            placeholder="#RRGGBB"
            onChange={hex => setText(hex)}
          />
          <ColorPickerField
            label="Accent"
            value={theme.primaryColor}
            placeholder="#RRGGBB"
            onChange={hex => setPrimary(hex)}
          />
          <ColorPickerField
            label="Accent foreground"
            value={theme.primaryForegroundColor ?? '#FFFFFF'}
            placeholder="#RRGGBB"
            onChange={hex => setTheme({ primaryForegroundColor: hex })}
          />
          <ColorPickerField
            label="Message background"
            value={theme.messageBackgroundColor ?? '#F9FAFB'}
            placeholder="#RRGGBB"
            onChange={hex => setTheme({ messageBackgroundColor: hex })}
          />
        </div>
      </div>

      <div>
        <div className="mb-2 text-sm font-semibold text-slate-700">Density</div>
        <div className="grid grid-cols-1 gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-[11px] text-slate-500">Cozy</span>
              <Slider
                aria-label="Spacing density"
                min={SPACE_MIN}
                max={SPACE_MAX}
                step={0.05}
                value={theme.spaceScale}
                onValueChange={(v: number[]) => {
                  setSpaceScale(v);
                }}
                className="w-full"
              />
              <span className="text-[11px] text-slate-500">Spacious</span>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div className="mb-2 text-sm font-semibold text-slate-700">
          Typography
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="mb-1 block text-[12px]">Font family</Label>
            <Select.Root
              value={fontKey}
              onValueChange={(key: string) => {
                const opt = FONT_OPTIONS.find(o => o.key === key);
                if (opt) setFontFamily(opt.value);
              }}
            >
              <Select.Trigger>
                <span>{fontLabel}</span>
                <Select.Icon />
              </Select.Trigger>
              <Select.Portal>
                <Select.Positioner>
                  <Select.Popup>
                    {FONT_OPTIONS.map(opt => (
                      <Select.Item key={opt.key} value={opt.key}>
                        {opt.label}
                      </Select.Item>
                    ))}
                    {fontKey === 'custom' ? (
                      <Select.Item value="custom" disabled>
                        Custom (kept)
                      </Select.Item>
                    ) : null}
                  </Select.Popup>
                </Select.Positioner>
              </Select.Portal>
            </Select.Root>
          </div>
          <div>
            <Label className="mb-1 block text-[12px]">Text size</Label>
            <Select.Root
              value={textSizeKey}
              onValueChange={(v: 'sm' | 'md' | 'lg' | 'xl') => setFontScale(v)}
            >
              <Select.Trigger>
                <span>{textSizeLabel}</span>
                <Select.Icon />
              </Select.Trigger>
              <Select.Portal>
                <Select.Positioner>
                  <Select.Popup>
                    <Select.Item value="sm">Tiny</Select.Item>
                    <Select.Item value="md">Default</Select.Item>
                    <Select.Item value="lg">Large</Select.Item>
                    <Select.Item value="xl">Huge</Select.Item>
                  </Select.Popup>
                </Select.Positioner>
              </Select.Portal>
            </Select.Root>
          </div>
        </div>
      </div>

      <div>
        <div className="mb-2 text-sm font-semibold text-slate-700">Corners</div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="mb-1 block text-[12px]">Corner radius</Label>
            <Select.Root
              value={radiusKey}
              onValueChange={(v: 'sm' | 'md' | 'lg') => setRadius(v)}
            >
              <Select.Trigger>
                <span>{radiusLabel}</span>
                <Select.Icon />
              </Select.Trigger>
              <Select.Portal>
                <Select.Positioner>
                  <Select.Popup>
                    <Select.Item value="sm">Subtle</Select.Item>
                    <Select.Item value="md">Medium</Select.Item>
                    <Select.Item value="lg">Rounded</Select.Item>
                  </Select.Popup>
                </Select.Positioner>
              </Select.Portal>
            </Select.Root>
          </div>
        </div>
      </div>
    </div>
  );
}
