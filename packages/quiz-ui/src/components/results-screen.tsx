import type { QuizTheme } from '@aery/types';
import { MDXContent } from '@aery/ui/components/blocks/mdx-content';
import { QuizLoading } from '@aery/ui/components/quiz-loading';
import { motion } from 'motion/react';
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

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: 'spring' as const,
        stiffness: 50,
        damping: 20,
      },
    },
  };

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
        <div
          className={`flex flex-1 flex-col items-center px-6 py-10 sm:px-8 sm:py-12 ${embedded ? 'min-h-0 overflow-y-auto' : ''}`}
        >
          {isLoading ? (
            <div className="flex flex-1 flex-col items-center justify-center min-h-[40vh]">
              <QuizLoading context="generating" />
              <div className="mt-8 flex flex-col items-center gap-2 opacity-60">
                <p className="text-xs text-foreground">Most results generate in 60 seconds</p>
              </div>
            </div>
          ) : resultCode ? (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="prose w-full max-w-3xl pb-8 pt-4 sm:pt-8"
            >
              {formattedGenerationSeconds ? (
                <motion.p
                  variants={itemVariants}
                  className="pb-4 text-xs font-medium tracking-wider text-foreground/40 uppercase"
                >
                  Generated in {formattedGenerationSeconds}s
                </motion.p>
              ) : null}
              <motion.div variants={itemVariants}>
                <MDXContent code={resultCode} />
              </motion.div>
            </motion.div>
          ) : (
            <div className="mx-auto max-w-xl space-y-4 py-20 text-center">
              <h1 className="text-3xl font-semibold text-foreground sm:text-4xl">Your Results</h1>
              <p className="text-base leading-relaxed text-foreground/70">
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
              className="inline-flex items-center gap-2 text-xs text-foreground/40 transition-colors hover:text-foreground/60"
            >
              <span>Made with Aery</span>
            </a>
          </div>
        ) : null}
      </div>
    </QuizThemeProvider>
  );
}
