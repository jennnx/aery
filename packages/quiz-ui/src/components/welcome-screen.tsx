import type { QuizTheme, WelcomeScreenConfig } from '@aery/types';
import { Button } from '@aery/ui/components/button';
import { cn } from '@aery/ui/lib/utils';
import * as React from 'react';
import { QuizSurface, type QuizSurfaceProps } from './quiz-surface';
import { QuizThemeProvider } from './quiz-theme-provider';

export interface WelcomeScreenProps {
  config: WelcomeScreenConfig;
  theme: QuizTheme;
  logoUrl?: string;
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
      className="mt-4"
      onClick={interactive ? handleClick : undefined}
      disabled={!interactive}
    >
      {config.ctaLabel}
    </Button>
  );

  const renderFullLayout = () => (
    <div className="flex h-full flex-1 flex-col items-center justify-center gap-6 px-6 py-10 text-center">
      {renderLogo()}
      <div className="mx-auto max-w-2xl space-y-4">
        <h1 className="text-foreground text-3xl font-semibold sm:text-4xl">{config.title}</h1>
        {imageUrl ? (
          <img
            src={imageUrl}
            alt="Welcome illustration"
            className={cn('h-full w-full max-h-[50%] rounded-lg object-cover my-4')}
            loading="lazy"
          />
        ) : null}
        {config.subtitle ? (
          <p className="text-foreground/70 text-base leading-relaxed">{config.subtitle}</p>
        ) : null}
      </div>
      {renderCta()}
    </div>
  );

  const renderSplitLayout = () => {
    const fitClass = config.image?.objectFit === 'contain' ? 'object-contain' : 'object-cover';
    return (
      <div className="flex h-full flex-1 flex-col gap-6 overflow-hidden md:flex-row">
        <div className="order-2 flex flex-1 items-center justify-center px-6 py-10 text-center md:order-1 md:items-start md:text-left">
          <div className="w-full space-y-4">
            <div className="flex flex-col items-center gap-4 md:items-start">
              {renderLogo()}
              <h1 className="text-foreground text-3xl font-semibold sm:text-4xl">{config.title}</h1>
            </div>
            {config.subtitle ? (
              <p className="text-foreground/70 text-base leading-relaxed">{config.subtitle}</p>
            ) : null}
            <div className="md:justify-start md:text-left">{renderCta()}</div>
          </div>
        </div>
        <div className="bg-muted/60 order-1 flex min-h-[240px] flex-1 items-center justify-center md:order-2">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt="Welcome illustration"
              className={cn('h-full w-full rounded-lg', fitClass)}
              loading="lazy"
            />
          ) : (
            <div className="bg-background/60 text-foreground/60 flex h-full w-full items-center justify-center rounded-lg border border-dashed border-[var(--border)] px-6 text-center text-sm">
              Add an image in the editor to complete this layout.
            </div>
          )}
        </div>
      </div>
    );
  };

  const content = config.layout === 'split' ? renderSplitLayout() : renderFullLayout();

  return (
    <QuizThemeProvider theme={theme} className="h-full w-full">
      <QuizSurface
        {...surfaceRest}
        scrollContent={scrollContent ?? false}
        contentClassName={contentClassName}
        content={content}
        showAeryWatermark={displayAeryLogo}
      />
    </QuizThemeProvider>
  );
}
