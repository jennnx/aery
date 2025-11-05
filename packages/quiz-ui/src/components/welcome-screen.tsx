import type { QuizTheme, WelcomeScreenConfig } from '@aery/types';
import { Button } from '@aery/ui/components/button';
import { cn } from '@aery/ui/lib/utils';
import * as React from 'react';
import { BusinessLogoHeader } from './business-logo-header';
import { QuizSurface, type QuizSurfaceProps } from './quiz-surface';
import { QuizThemeProvider } from './quiz-theme-provider';

export interface WelcomeScreenProps {
  config: WelcomeScreenConfig;
  theme: QuizTheme;
  logoUrl?: string;
  businessLogoUrl?: string;
  businessLogoPlacement?: 'top-left' | 'top-right';
  imageUrl?: string | null;
  onStart?: () => void;
  preview?: boolean;
  surfaceProps?: Omit<QuizSurfaceProps, 'content' | 'children' | 'showAeryWatermark'>;
  surfaceContentClassName?: string;
  displayAeryLogo?: boolean;
}

export function WelcomeScreen({
  config,
  theme,
  logoUrl,
  businessLogoUrl,
  businessLogoPlacement,
  imageUrl,
  onStart,
  preview = false,
  surfaceProps,
  surfaceContentClassName,
  displayAeryLogo = false,
}: WelcomeScreenProps) {
  const interactive = Boolean(onStart) && !preview;
  const handleClick = React.useCallback(() => {
    if (interactive && onStart) {
      onStart();
    }
  }, [interactive, onStart]);

  const {
    contentClassName: contentClassNameProp,
    scrollContent,
    ...surfaceRest
  } = surfaceProps ?? {};
  const contentClassName = cn(
    'flex min-h-[420px] flex-1 flex-col p-0',
    contentClassNameProp,
    surfaceContentClassName
  );

  const renderLogo = () =>
    logoUrl ? <img src={logoUrl} alt="Brand logo" className="h-10 w-auto" loading="lazy" /> : null;

  const renderCta = () => (
    <Button
      type="button"
      size="lg"
      onClick={interactive ? handleClick : undefined}
      disabled={!interactive}
    >
      {config.ctaLabel}
    </Button>
  );

  const content = (
    <div className="flex min-h-full flex-1 flex-col items-center justify-center gap-8 px-6 py-10 text-center">
      {renderLogo()}
      <div className="mx-auto space-y-12">
        <h1 className="text-foreground text-3xl font-semibold sm:text-4xl">{config.title}</h1>
        {imageUrl ? (
          <img
            src={imageUrl}
            alt="Welcome illustration"
            className="my-4 max-h-[65vh] w-full rounded-lg object-cover"
            loading="lazy"
          />
        ) : null}
        {config.subtitle ? (
          <p className="text-foreground/70 text-base leading-relaxed">{config.subtitle}</p>
        ) : null}
        {renderCta()}
      </div>
    </div>
  );

  return (
    <QuizThemeProvider theme={theme} className="h-full w-full">
      <div className="flex h-full w-full flex-col">
        <BusinessLogoHeader logoUrl={businessLogoUrl} placement={businessLogoPlacement} />
        <QuizSurface
          {...surfaceRest}
          // Ensure the surface fills remaining space beneath the header without forcing h-full
          heightClassName={surfaceRest.heightClassName ?? 'min-h-0 flex-1'}
          scrollContent={scrollContent ?? false}
          contentClassName={contentClassName}
          content={content}
          showAeryWatermark={displayAeryLogo}
        />
      </div>
    </QuizThemeProvider>
  );
}
