import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { Input } from '@aery/ui/components/input';
import { Label } from '@aery/ui/components/label';
import { Select } from '@aery/ui/components/select';

export function ThemeDebugPanel() {
  const theme = useQuizDraftStore(s => s.draft?.C.theme);
  const setPrimary = useQuizDraftStore(s => s.setThemePrimary);
  const setText = useQuizDraftStore(s => s.setThemeText);
  const setBackground = useQuizDraftStore(s => s.setThemeBackground);
  const setFontFamily = useQuizDraftStore(s => s.setThemeFontFamily);
  const setFontScale = useQuizDraftStore(s => s.setThemeFontScale);
  const setRadius = useQuizDraftStore(s => s.setThemeRadius);

  if (!theme) return null;

  return (
    <div className="pointer-events-auto fixed right-3 bottom-3 z-50 rounded-md border bg-white/90 p-3 shadow">
      <div className="mb-2 text-xs font-semibold text-slate-700">
        Theme Debug
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="mb-1 block text-[10px]">Primary</Label>
          <Input
            type="color"
            value={theme.primaryColor}
            onChange={e => setPrimary((e.target as HTMLInputElement).value)}
          />
        </div>
        <div>
          <Label className="mb-1 block text-[10px]">Text</Label>
          <Input
            type="color"
            value={theme.textColor}
            onChange={e => setText((e.target as HTMLInputElement).value)}
          />
        </div>
        <div>
          <Label className="mb-1 block text-[10px]">Background</Label>
          <Input
            type="color"
            value={theme.backgroundColor}
            onChange={e => setBackground((e.target as HTMLInputElement).value)}
          />
        </div>
        <div>
          <Label className="mb-1 block text-[10px]">Font family</Label>
          <Input
            type="text"
            value={theme.fontFamily}
            onChange={e => setFontFamily((e.target as HTMLInputElement).value)}
          />
        </div>
        <div>
          <Label className="mb-1 block text-[10px]">Font scale</Label>
          <Select.Root
            value={typeof theme.fontScale === 'number' ? 'md' : theme.fontScale}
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
        <div>
          <Label className="mb-1 block text-[10px]">Radius</Label>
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
  );
}
