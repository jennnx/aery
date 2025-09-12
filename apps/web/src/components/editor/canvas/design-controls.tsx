import { Input } from '@aery/ui/components/input';
import { Label } from '@aery/ui/components/label';
import { Select } from '@aery/ui/components/select';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';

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
  const setRadius = useQuizDraftStore(s => s.setThemeRadius);

  if (!theme) return null;

  const fontKey = resolveFontKey(theme.fontFamily);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="mb-2 text-sm font-semibold text-slate-700">Colors</div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="mb-1 block text-[12px]">Primary</Label>
            <Input
              type="color"
              value={theme.primaryColor}
              onChange={e => setPrimary((e.target as HTMLInputElement).value)}
            />
          </div>
          <div>
            <Label className="mb-1 block text-[12px]">Primary foreground</Label>
            <Input
              type="color"
              value={theme.primaryForegroundColor ?? '#FFFFFF'}
              onChange={e =>
                setTheme({
                  primaryForegroundColor: (e.target as HTMLInputElement).value,
                })
              }
            />
          </div>
          <div>
            <Label className="mb-1 block text-[12px]">Text</Label>
            <Input
              type="color"
              value={theme.textColor}
              onChange={e => setText((e.target as HTMLInputElement).value)}
            />
          </div>
          <div>
            <Label className="mb-1 block text-[12px]">Background</Label>
            <Input
              type="color"
              value={theme.backgroundColor}
              onChange={e =>
                setBackground((e.target as HTMLInputElement).value)
              }
            />
          </div>
          <div>
            <Label className="mb-1 block text-[12px]">Message background</Label>
            <Input
              type="color"
              value={theme.messageBackgroundColor ?? '#F9FAFB'}
              onChange={e =>
                setTheme({
                  messageBackgroundColor: (e.target as HTMLInputElement).value,
                })
              }
            />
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
              <Select.Trigger />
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
            <Label className="mb-1 block text-[12px]">Font scale</Label>
            <Select.Root
              value={
                typeof theme.fontScale === 'number' ? 'md' : theme.fontScale
              }
              onValueChange={(v: 'sm' | 'md' | 'lg') => setFontScale(v)}
            >
              <Select.Trigger />
              <Select.Portal>
                <Select.Positioner>
                  <Select.Popup>
                    <Select.Item value="sm">sm</Select.Item>
                    <Select.Item value="md">md</Select.Item>
                    <Select.Item value="lg">lg</Select.Item>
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
            <Label className="mb-1 block text-[12px]">Radius</Label>
            <Select.Root
              value={typeof theme.radius === 'number' ? 'md' : theme.radius}
              onValueChange={(v: 'sm' | 'md' | 'lg' | 'pill') => setRadius(v)}
            >
              <Select.Trigger />
              <Select.Portal>
                <Select.Positioner>
                  <Select.Popup>
                    <Select.Item value="sm">sm</Select.Item>
                    <Select.Item value="md">md</Select.Item>
                    <Select.Item value="lg">lg</Select.Item>
                    <Select.Item value="pill">pill</Select.Item>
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
