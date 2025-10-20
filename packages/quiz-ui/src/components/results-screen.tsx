import type { QuizTheme } from '@aery/types';
import { MDXContent } from '@aery/ui/components/blocks/mdx-content';
import { ChatThinking } from '@aery/ui/components/chat-thinking';
import { QuizThemeProvider } from './quiz-theme-provider';

export interface ResultsScreenProps {
  theme: QuizTheme;
  displayAeryLogo?: boolean;
  code?: string;
  isLoading?: boolean;
}

export function ResultsScreen({
  theme,
  displayAeryLogo = false,
  code: resultCode,
  isLoading = false,
}: ResultsScreenProps) {
  return (
    <QuizThemeProvider theme={theme} className="h-full w-full">
      <div className="flex h-full min-h-screen w-full flex-col overflow-y-auto bg-background">
        <div className="flex flex-1 flex-col items-center px-6 py-10 sm:px-8 sm:py-12">
          {isLoading ? (
            <div className="flex flex-col items-center gap-4 py-20">
              <ChatThinking />
              <p className="text-foreground/70 text-sm">Generating your personalized results...</p>
            </div>
          ) : resultCode ? (
            <div className="w-full max-w-xl lg:max-w-2xl xl:max-w-3xl prose space-y-6 pt-20 pb-8">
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
          <div className="flex justify-center border-t border-foreground/10 px-4 pb-6 pt-4 sm:px-8">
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
