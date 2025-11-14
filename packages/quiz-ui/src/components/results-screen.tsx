import type { QuizTheme } from '@aery/types';
import { MDXContent } from '@aery/ui/components/blocks/mdx-content';
import { QuizLoading } from '@aery/ui/components/quiz-loading';
import { BusinessLogoHeader } from './business-logo-header';
import { QuizThemeProvider } from './quiz-theme-provider';

export interface ResultsScreenProps {
  theme: QuizTheme;
  businessLogoUrl?: string;
  businessLogoPlacement?: 'top-left' | 'top-right';
  displayAeryLogo?: boolean;
  code?: string;
  isLoading?: boolean;
  embedded?: boolean;
  generationSeconds?: number;
}

export function ResultsScreen({
  theme,
  businessLogoUrl,
  businessLogoPlacement,
  displayAeryLogo = false,
  code: resultCode,
  isLoading = false,
  embedded = false,
  generationSeconds,
}: ResultsScreenProps) {
  const formattedGenerationSeconds =
    typeof generationSeconds === 'number'
      ? Math.max(generationSeconds, 0).toFixed(1).replace(/\.0$/, '')
      : null;

  return (
    <QuizThemeProvider theme={theme} className="w-full h-full">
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
        <div
          className={`flex flex-1 flex-col items-center px-6 py-10 sm:px-8 sm:py-12 ${embedded ? 'overflow-y-auto min-h-0' : ''}`}
        >
          {isLoading ? (
            <div className="flex flex-col items-center gap-8 py-20">
              <QuizLoading context="generating" className="flex flex-col items-center gap-8" />
              <div className="flex flex-col items-center gap-2 mt-4">
                <p className="text-foreground/60 text-xs">
                  Most results generate within 60 seconds
                </p>
              </div>
            </div>
          ) : resultCode ? (
            <div className="w-full max-w-xl lg:max-w-2xl xl:max-w-3xl prose space-y-4 pt-4 sm:pt-8 pb-8">
              {formattedGenerationSeconds ? (
                <p className="text-foreground/60 text-xs uppercase tracking-wide">
                  [Preview] Generated in {formattedGenerationSeconds}s
                </p>
              ) : null}
              <MDXContent code={resultCode} />
            </div>
          ) : (
            <div className="mx-auto max-w-xl space-y-4 py-20 text-center">
              <h1 className="text-foreground text-3xl font-semibold sm:text-4xl">Your Results</h1>
              <p className="text-foreground/70 text-base leading-relaxed">
                Your personalized results will appear here.
              </p>
            </div>
          )}
        </div>

        {displayAeryLogo ? (
          <div className="flex flex-shrink-0 justify-center border-t border-foreground/10 px-4 pb-6 pt-4 sm:px-8">
            <a
              href="https://tryaery.com"
              target="_blank"
              rel="noreferrer"
              className="text-foreground/60 hover:text-foreground/80 inline-flex items-center gap-2 text-xs transition-colors"
            >
              <span>Made with Aery</span>
            </a>
          </div>
        ) : null}
      </div>
    </QuizThemeProvider>
  );
}
