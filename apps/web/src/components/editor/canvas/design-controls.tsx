import type { QuizDraftPayload } from '@aery/types';
import { Card } from '@aery/ui/components/card';
import { Label } from '@aery/ui/components/label';
import { Select } from '@aery/ui/components/select';
import { Slider } from '@aery/ui/components/slider';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { ColorPickerField } from './color-picker-field';
import { LogoControls } from './logo-controls';
import { SPACE_MAX, SPACE_MIN } from '@aery/types';
import { cn } from '@aery/ui/lib/utils';
import { Switch } from '@aery/ui/components/switch';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@aery/ui/components/tooltip';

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

function SectionCard({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card
      className={cn(
        'border-border/40 border bg-white/70 shadow-[0px_12px_36px_rgba(15,23,42,0.08)] backdrop-blur',
        className
      )}
    >
      <div className="flex flex-col gap-6 p-6">
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          {description ? (
            <p className="text-sm text-slate-500">{description}</p>
          ) : null}
        </div>
        {children}
      </div>
    </Card>
  );
}

function TypographyPreview({ fontFamily }: { fontFamily: string }) {
  return (
    <div
      className="border-border/30 rounded-2xl border bg-slate-50/70 p-4 shadow-inner"
      style={{ fontFamily }}
    >
      <p className="text-xs font-medium tracking-widest text-slate-500 uppercase">
        Preview
      </p>
      <p className="mt-2 text-lg font-semibold text-slate-900">
        Headline looks like this
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Body copy follows suit with thoughtful hierarchy and airy spacing.
      </p>
    </div>
  );
}

function SpacePreview({ value }: { value: number }) {
  const normalized = Math.round(value * 100);
  const bars = Array.from({ length: 4 }, (_, idx) => idx);
  return (
    <div className="border-border/30 flex items-center justify-between gap-4 rounded-2xl border bg-slate-50/70 p-4">
      <div
        className="flex h-12 flex-1 items-end"
        style={{ gap: `calc(0.3rem * ${value.toFixed(2)})` }}
      >
        {bars.map(i => (
          <div
            key={i}
            className="w-full rounded-full bg-slate-300/70"
            style={{ height: `${40 + i * 12}px` }}
          />
        ))}
      </div>
      <div className="text-right text-xs text-slate-500">
        <div>{normalized}%</div>
        <div>Spacing</div>
      </div>
    </div>
  );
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

  const spaceValue = theme.spaceScale[0] ?? 1;

  return (
    <div className="flex flex-col gap-6">
      <SectionCard
        title="Progress"
        description="Show a subtle progress indicator during the quiz runtime."
      >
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
      </SectionCard>
      <SectionCard
        title="Brand"
        description="Upload your logo and tune the palette so the quiz feels unmistakably yours."
      >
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
      </SectionCard>

      <SectionCard
        title="Typography"
        description="Choose a voice and scale that mirrors your brand tone."
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_240px]">
          <div className="space-y-4">
            <div>
              <Label className="mb-1 block text-xs font-semibold tracking-[0.22em] text-slate-500 uppercase">
                Font Family
              </Label>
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
                          Custom font (kept)
                        </Select.Item>
                      ) : null}
                    </Select.Popup>
                  </Select.Positioner>
                </Select.Portal>
              </Select.Root>
            </div>
            <div>
              <Label className="mb-1 block text-xs font-semibold tracking-[0.22em] text-slate-500 uppercase">
                Text Size
              </Label>
              <Select.Root
                value={textSizeKey}
                onValueChange={(v: 'sm' | 'md' | 'lg' | 'xl') =>
                  setFontScale(v)
                }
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
          <TypographyPreview fontFamily={theme.fontFamily} />
        </div>
      </SectionCard>

      <SectionCard
        title="Density & Corners"
        description="Dial in breathing room and the softness of interface elements."
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_240px]">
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
            <div>
              <Label className="mb-1 block text-xs font-semibold tracking-[0.22em] text-slate-500 uppercase">
                Corner Radius
              </Label>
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
          <SpacePreview value={spaceValue} />
        </div>
      </SectionCard>
    </div>
  );
}
