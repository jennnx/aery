import { findFontByStack, SUPPORTED_FONTS } from '@aery/quiz-ui';
import type { QuizDraftPayload } from '@aery/types';
import { createDefaultConfig, SPACE_MAX, SPACE_MIN } from '@aery/types';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@aery/ui/components/field';
import { Slider } from '@aery/ui/components/slider';
import { Switch } from '@aery/ui/components/switch';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@aery/ui/components/tooltip';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { CanvasSection } from '../ui/canvas-section';
import { ColorPickerField } from '../ui/color-picker-field';
import { DesignSelect } from '../ui/design-select';
import { AssistantLogoControls } from './assistant-logo-controls';
import { BusinessLogoControls } from './business-logo-controls';
import { SocialPreviewControls } from './social-preview-controls';

const FONT_OPTIONS = SUPPORTED_FONTS.map(f => ({
  key: f.key,
  label: f.label,
  value: f.cssStack,
}));

function resolveFontKey(current: string | undefined): string {
  if (!current) return 'inter';
  const found = findFontByStack(current);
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
  const displayAeryLogo = useQuizDraftStore(s => s.draft?.C?.displayAeryLogo ?? true);

  if (!theme) return null;

  const fontKey = resolveFontKey(theme.fontFamily);
  const fontLabel = FONT_OPTIONS.find(o => o.key === fontKey)?.label ?? 'Custom font';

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

  const radiusKey: 'sm' | 'md' | 'lg' = (typeof theme.radius === 'number' ? 'md' : theme.radius) as
    | 'sm'
    | 'md'
    | 'lg';
  const radiusLabelMap: Record<'sm' | 'md' | 'lg', string> = {
    sm: 'Subtle',
    md: 'Medium',
    lg: 'Rounded',
  };
  const radiusLabel = radiusLabelMap[radiusKey];

  return (
    <div className="flex flex-col gap-8">
      <CanvasSection
        title="Progress"
        subtitle="Show a subtle progress indicator during the quiz runtime."
      >
        <FieldGroup>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel className="text-sm font-medium">Show progress</FieldLabel>
              <FieldDescription>Recommended. Helps orient respondents.</FieldDescription>
            </FieldContent>
            <Switch
              checked={showProgress}
              onCheckedChange={(checked: boolean) => {
                const currentDraft = useQuizDraftStore.getState().draft;
                const draftTheme = currentDraft?.C?.theme ?? theme;
                const nextC: QuizDraftPayload['C'] = {
                  ...(currentDraft?.C ?? createDefaultConfig()),
                  theme: draftTheme,
                  showProgress: checked,
                };
                setStatePatch({ C: nextC });
              }}
            />
          </Field>
        </FieldGroup>
      </CanvasSection>
      <CanvasSection
        title="Brand"
        subtitle="Upload your logo and tune the palette so the quiz feels unmistakably yours."
      >
        <FieldGroup>
          <BusinessLogoControls />

          <Field orientation="horizontal">
            <FieldContent>
              <div className="flex items-center gap-2">
                <FieldLabel className="text-sm font-medium">Display Aery watermark</FieldLabel>
                <TooltipProvider delayDuration={120}>
                  <Tooltip>
                    <TooltipTrigger asChild={true}>
                      <button
                        type="button"
                        className="text-[11px] font-medium text-slate-400 underline decoration-dotted underline-offset-4 transition-colors hover:text-slate-500"
                      >
                        What is this?
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs text-left leading-relaxed">
                      When displaying the Aery logo, the first 100 leads collected from this quiz do
                      not count to your monthly limit.
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <FieldDescription>Get 100 leads for free.</FieldDescription>
            </FieldContent>
            <Switch
              checked={displayAeryLogo}
              onCheckedChange={(checked: boolean) => {
                const currentDraft = useQuizDraftStore.getState().draft;
                const draftTheme = currentDraft?.C?.theme ?? theme;
                const nextC: QuizDraftPayload['C'] = {
                  ...(currentDraft?.C ?? createDefaultConfig()),
                  theme: draftTheme,
                  displayAeryLogo: checked,
                };
                setStatePatch({ C: nextC });
              }}
            />
          </Field>

          <Field>
            <FieldLabel className="text-sm font-medium">Palette</FieldLabel>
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
            </div>
          </Field>
        </FieldGroup>
      </CanvasSection>

      <CanvasSection
        title="Social sharing"
        subtitle="Upload an Open Graph image for social previews."
      >
        <FieldGroup>
          <SocialPreviewControls />
        </FieldGroup>
      </CanvasSection>

      <CanvasSection
        title="Assistant Logo"
        subtitle="Choose how the assistant appears in chat messages."
      >
        <AssistantLogoControls />
      </CanvasSection>

      <CanvasSection
        title="Typography"
        subtitle="Choose a voice and scale that mirrors your brand tone."
      >
        <FieldGroup>
          <DesignSelect
            label="Font Family"
            value={fontKey}
            placeholder={fontLabel}
            options={[
              ...SUPPORTED_FONTS.map(opt => ({
                value: opt.key,
                label: opt.label,
              })),
              ...(fontKey === 'custom' ? [{ value: 'custom', label: 'Custom font (kept)' }] : []),
            ]}
            onValueChange={(key: string) => {
              const opt = SUPPORTED_FONTS.find(o => o.key === key);
              if (opt) setFontFamily(opt.cssStack);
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
            onValueChange={(v: string) => setFontScale(v as 'sm' | 'md' | 'lg' | 'xl')}
          />
        </FieldGroup>
      </CanvasSection>

      <CanvasSection
        title="Density & Corners"
        subtitle="Dial in breathing room and the softness of interface elements."
      >
        <FieldGroup>
          <Field>
            <FieldLabel className="text-sm font-medium">Spacing</FieldLabel>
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
          </Field>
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
        </FieldGroup>
      </CanvasSection>
    </div>
  );
}
