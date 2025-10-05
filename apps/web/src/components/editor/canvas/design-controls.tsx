import type { QuizDraftPayload } from '@aery/types';
import { Label } from '@aery/ui/components/label';
import { Slider } from '@aery/ui/components/slider';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { ColorPickerField } from './color-picker-field';
import { LogoControls } from './logo-controls';
import { SPACE_MAX, SPACE_MIN } from '@aery/types';
import { Switch } from '@aery/ui/components/switch';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@aery/ui/components/tooltip';
import { DesignSelect } from './design-select';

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
  const showProgress = useQuizDraftStore(s => s.draft?.C?.showProgress ?? true);
  const setTheme = useQuizDraftStore(s => s.setTheme);
  const setPrimary = useQuizDraftStore(s => s.setThemePrimary);
  const setText = useQuizDraftStore(s => s.setThemeText);
  const setBackground = useQuizDraftStore(s => s.setThemeBackground);
  const setFontFamily = useQuizDraftStore(s => s.setThemeFontFamily);
  const setFontScale = useQuizDraftStore(s => s.setThemeFontScale);
  const setSpaceScale = useQuizDraftStore(s => s.setThemeSpaceScale);
  const setRadius = useQuizDraftStore(s => s.setThemeRadius);
  const setStatePatch = useQuizDraftStore(s => s.setStatePatch);
  const displayAeryLogo = useQuizDraftStore(
    s => s.draft?.C?.displayAeryLogo ?? true
  );

  if (!theme) return null;

  const fontKey = resolveFontKey(theme.fontFamily);
  const fontLabel =
    FONT_OPTIONS.find(o => o.key === fontKey)?.label ?? 'Custom font';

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
    <div className="flex flex-col gap-8">
      <section className="space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Progress</h3>
          <p className="mt-1 text-sm text-slate-500">
            Show a subtle progress indicator during the quiz runtime.
          </p>
        </div>
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Label className="text-xs font-semibold tracking-[0.22em] text-slate-500 uppercase">
              Show progress
            </Label>
            <p className="text-xs text-slate-500">
              Recommended. Helps orient respondents.
            </p>
          </div>
          <Switch
            checked={showProgress}
            onCheckedChange={(checked: boolean) => {
              const currentDraft = useQuizDraftStore.getState().draft;
              const draftTheme = currentDraft?.C?.theme ?? theme;
              const nextC: QuizDraftPayload['C'] = {
                ...(currentDraft?.C ?? { theme: draftTheme }),
                theme: draftTheme,
                showProgress: checked,
              };
              setStatePatch({ C: nextC });
            }}
          />
        </div>
      </section>
      <section className="space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Brand</h3>
          <p className="mt-1 text-sm text-slate-500">
            Upload your logo and tune the palette so the quiz feels unmistakably
            yours.
          </p>
        </div>
        <div className="space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Label className="text-xs font-semibold tracking-[0.22em] text-slate-500 uppercase">
                  Display Aery logo
                </Label>
                <TooltipProvider delayDuration={120}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        className="text-[11px] font-medium text-slate-400 underline decoration-dotted underline-offset-4 transition-colors hover:text-slate-500"
                      >
                        What is this?
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs text-left leading-relaxed">
                      When displaying the Aery logo, the first 100 leads
                      collected from this quiz do not count to your monthly
                      limit.
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <p className="text-xs text-slate-500">
                A subtle “Made with Aery” badge helps prospects discover the
                platform powering their experience.
              </p>
            </div>
            <Switch
              checked={displayAeryLogo}
              onCheckedChange={(checked: boolean) => {
                const currentDraft = useQuizDraftStore.getState().draft;
                const draftTheme = currentDraft?.C?.theme ?? theme;
                const nextC: QuizDraftPayload['C'] = {
                  ...(currentDraft?.C ?? { theme: draftTheme }),
                  theme: draftTheme,
                  displayAeryLogo: checked,
                };
                setStatePatch({ C: nextC });
              }}
            />
          </div>
          <div className="space-y-3">
            <Label className="text-xs font-semibold tracking-[0.22em] text-slate-500 uppercase">
              Logo
            </Label>
            <LogoControls />
          </div>
          <div className="space-y-3">
            <Label className="text-xs font-semibold tracking-[0.22em] text-slate-500 uppercase">
              Palette
            </Label>
            <div className="grid gap-4 md:grid-cols-2">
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
                label="Accent Foreground"
                value={theme.primaryForegroundColor ?? '#FFFFFF'}
                placeholder="#RRGGBB"
                onChange={hex => setTheme({ primaryForegroundColor: hex })}
              />
              <ColorPickerField
                label="Message Surface"
                value={theme.messageBackgroundColor ?? '#F9FAFB'}
                placeholder="#RRGGBB"
                onChange={hex => setTheme({ messageBackgroundColor: hex })}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Typography</h3>
          <p className="mt-1 text-sm text-slate-500">
            Choose a voice and scale that mirrors your brand tone.
          </p>
        </div>
        <div className="space-y-4">
          <DesignSelect
            label="Font Family"
            value={fontKey}
            placeholder={fontLabel}
            options={[
              ...FONT_OPTIONS.map(opt => ({
                value: opt.key,
                label: opt.label,
              })),
              ...(fontKey === 'custom'
                ? [{ value: 'custom', label: 'Custom font (kept)' }]
                : []),
            ]}
            onValueChange={(key: string) => {
              const opt = FONT_OPTIONS.find(o => o.key === key);
              if (opt) setFontFamily(opt.value);
            }}
          />
          <DesignSelect
            label="Text Size"
            value={textSizeKey}
            placeholder={textSizeLabel}
            options={[
              { value: 'sm', label: 'Tiny' },
              { value: 'md', label: 'Default' },
              { value: 'lg', label: 'Large' },
              { value: 'xl', label: 'Huge' },
            ]}
            onValueChange={(v: string) =>
              setFontScale(v as 'sm' | 'md' | 'lg' | 'xl')
            }
          />
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Density & Corners
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Dial in breathing room and the softness of interface elements.
          </p>
        </div>
        <div className="space-y-5">
          <div className="space-y-3">
            <Label className="text-xs font-semibold tracking-[0.22em] text-slate-500 uppercase">
              Spacing
            </Label>
            <div className="flex items-center gap-4">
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
                className="flex-1"
              />
              <span className="text-[11px] text-slate-500">Spacious</span>
            </div>
          </div>
          <DesignSelect
            label="Corner Radius"
            value={radiusKey}
            placeholder={radiusLabel}
            options={[
              { value: 'sm', label: 'Subtle' },
              { value: 'md', label: 'Medium' },
              { value: 'lg', label: 'Rounded' },
            ]}
            onValueChange={(v: string) => setRadius(v as 'sm' | 'md' | 'lg')}
          />
        </div>
      </section>
    </div>
  );
}
