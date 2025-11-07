import type { QuizTheme, WelcomeScreenConfig } from '@aery/types';
import { Button } from '@aery/ui/components/button';
import * as React from 'react';
import { AERY_LOGO_SRC } from '../assets/aery-logo';
import { BusinessLogoHeader } from './business-logo-header';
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
  displayAeryLogo?: boolean;
  embedded?: boolean;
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
  displayAeryLogo = false,
  embedded = false,
}: WelcomeScreenProps) {
  const interactive = Boolean(onStart) && !preview;
  const handleClick = React.useCallback(() => {
    if (interactive && onStart) {
      onStart();
    }
  }, [interactive, onStart]);

  return (
    <QuizThemeProvider theme={theme} className="h-full w-full">
      <div
        className={
          embedded
            ? 'flex h-full min-h-0 w-full flex-col overflow-hidden bg-background'
            : 'flex h-full min-h-screen w-full flex-col overflow-y-auto bg-background'
        }
      >
        {businessLogoUrl && (
          <div
            className="w-full px-2 py-4 sm:px-8 sm:py-8 xl:px-32"
            style={{ backgroundColor: 'var(--background)' }}
          >
            <BusinessLogoHeader logoUrl={businessLogoUrl} placement={businessLogoPlacement} />
          </div>
        )}

        <div className="flex min-h-[420px] flex-1 flex-col items-center justify-center gap-8 px-6 py-10 text-center max-w-2xl mx-auto">
          {logoUrl && <img src={logoUrl} alt="Brand logo" className="h-10 w-auto" loading="lazy" />}
          <div className="mx-auto space-y-12">
            <h1 className="text-foreground text-3xl font-semibold sm:text-4xl">{config.title}</h1>
            {imageUrl && (
              <img
                src={imageUrl}
                alt="Welcome illustration"
                className="my-4 w-full rounded-lg object-cover"
                loading="lazy"
              />
            )}
            {config.subtitle && (
              <p className="text-foreground/70 text-base leading-relaxed">{config.subtitle}</p>
            )}
            <Button
              type="button"
              size="lg"
              onClick={interactive ? handleClick : undefined}
              disabled={!interactive}
            >
              {config.ctaLabel}
            </Button>
          </div>
        </div>

        {displayAeryLogo && (
          <div className="flex flex-shrink-0 justify-center border-t border-white/20 px-4 pb-6 pt-4 sm:px-8">
            <a
              href="https://tryaery.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/80 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-[0_6px_24px_rgba(15,23,42,0.08)] backdrop-blur transition-colors hover:text-slate-700"
            >
              <span>Made with Aery</span>
              <img src={AERY_LOGO_SRC} alt="Aery logo" className="h-4 w-4" loading="lazy" />
            </a>
          </div>
        )}
      </div>
    </QuizThemeProvider>
  );
}
