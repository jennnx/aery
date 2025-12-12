import type { QuizTheme } from '@aery/types';
import { MDXContent } from '@aery/ui/components/blocks/mdx-content';
import { QuizLoading } from '@aery/ui/components/quiz-loading';
import { Loader2, RefreshCcw } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { BusinessLogoHeader } from './business-logo-header';
import { GhostEditor } from './ghost-editor';
import { QuizThemeProvider } from './quiz-theme-provider';
import { ReasoningAccordion } from './reasoning-accordion';

export type StreamStatus = 'idle' | 'streaming' | 'compiling' | 'complete' | 'error';

export interface ResultsScreenProps {
  theme: QuizTheme;
  businessLogoUrl?: string;
  businessLogoPlacement?: 'top-left' | 'top-right';
  displayAeryLogo?: boolean;
  code?: string;
  isLoading?: boolean;
  embedded?: boolean;
  generationSeconds?: number;
  /** Streaming status - when provided, enables streaming UI */
  streamStatus?: StreamStatus;
  /** Raw reasoning text from LLM (shown in collapsible) */
  reasoningText?: string | null;
  /** Raw MDX text before compilation (shown during streaming) */
  rawMdxText?: string | null;
  /** Callback to retry streaming when there's an error */
  onRetry?: () => void;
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
  streamStatus,
  reasoningText,
  rawMdxText,
  onRetry,
}: ResultsScreenProps) {
  const [isReasoningExpanded, setIsReasoningExpanded] = useState(false);
  const [hasAutoOpened, setHasAutoOpened] = useState(false);
  const [hasAutoClosed, setHasAutoClosed] = useState(false);

  // Determine if we're in streaming mode
  const isStreaming = streamStatus === 'streaming' || streamStatus === 'compiling';
  const isStreamError = streamStatus === 'error';
  const hasStreamingContent = Boolean(reasoningText || rawMdxText);
  const showStreamingUI =
    isStreaming || (streamStatus === 'complete' && !resultCode && hasStreamingContent);
  const formattedGenerationSeconds =
    typeof generationSeconds === 'number'
      ? Math.max(generationSeconds, 0).toFixed(1).replace(/\.0$/, '')
      : null;

  const mdxStarted = Boolean(rawMdxText && rawMdxText.length > 0);

  // Auto-open right when streaming begins (so no placeholder line appears then shifts)
  useEffect(() => {
    if (!hasAutoOpened && isStreaming) {
      setIsReasoningExpanded(true);
      setHasAutoOpened(true);
    }
  }, [isStreaming, hasAutoOpened]);

  // Auto-close when result generation starts
  useEffect(() => {
    if (mdxStarted && !hasAutoClosed) {
      setIsReasoningExpanded(false);
      setHasAutoClosed(true);
    }
  }, [mdxStarted, hasAutoClosed]);

  // For the accordion only: treat "MDX started" as "thinking finished"
  const reasoningAccordionStatus: StreamStatus =
    streamStatus === 'complete' || mdxStarted ? 'complete' : (streamStatus ?? 'idle');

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
          {isStreamError ? (
            <div className="mx-auto w-full max-w-xl space-y-4 py-20 text-center">
              <h1 className="text-3xl font-semibold text-foreground sm:text-4xl">
                We couldn&apos;t generate your results
              </h1>
              <p className="text-base leading-relaxed text-foreground/70">
                Something went wrong while generating your personalized results.
              </p>
              {onRetry ? (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    <RefreshCcw className="h-4 w-4" />
                    Try again
                  </button>
                </div>
              ) : null}
              {hasStreamingContent ? (
                <details className="mx-auto max-w-2xl rounded-lg border border-foreground/10 bg-foreground/5 p-4 text-left">
                  <summary className="cursor-pointer select-none text-sm font-medium text-foreground/70">
                    Show details
                  </summary>
                  {reasoningText ? (
                    <div className="mt-3">
                      <p className="text-xs font-medium tracking-wider text-foreground/40 uppercase">
                        Thinking
                      </p>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground/70">
                        {reasoningText}
                      </p>
                    </div>
                  ) : null}
                  {rawMdxText ? (
                    <div className="mt-4">
                      <p className="text-xs font-medium tracking-wider text-foreground/40 uppercase">
                        Draft
                      </p>
                      <pre className="mt-2 max-h-[40vh] overflow-auto whitespace-pre-wrap rounded-md border border-foreground/10 bg-background p-3 text-xs leading-relaxed text-foreground/70">
                        {rawMdxText}
                      </pre>
                    </div>
                  ) : null}
                </details>
              ) : null}
            </div>
          ) : isLoading && !showStreamingUI ? (
            <div className="flex flex-1 flex-col items-center justify-center min-h-[40vh]">
              <QuizLoading context="generating" />
            </div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              {showStreamingUI ? (
                <motion.div
                  key="streaming"
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  exit={{ opacity: 0 }}
                  className="prose w-full max-w-3xl pb-8 pt-4 sm:pt-8"
                >
                  <motion.div variants={itemVariants}>
                    <ReasoningAccordion
                      reasoningText={reasoningText ?? null}
                      streamStatus={reasoningAccordionStatus}
                      isOpen={isReasoningExpanded}
                      onToggle={() => setIsReasoningExpanded(!isReasoningExpanded)}
                    />
                  </motion.div>

                  <motion.div variants={itemVariants}>
                    {rawMdxText ? (
                      <div className="relative mt-12 flex flex-col gap-6">
                        <div className="relative">
                          <GhostEditor
                            text={rawMdxText}
                            className={
                              streamStatus === 'compiling'
                                ? 'opacity-40 blur-[2px] transition-all duration-500'
                                : ''
                            }
                          />
                          {streamStatus === 'compiling' && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="flex items-center gap-2 rounded-full bg-background/80 px-4 py-2 text-sm text-foreground/80 shadow-sm backdrop-blur-md border border-foreground/5">
                                <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-primary" />
                                <span>Compiling result...</span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : streamStatus === 'compiling' ? (
                      <div className="flex items-center gap-2 text-sm text-foreground/60">
                        <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-foreground/40" />
                        <span>Compiling result...</span>
                      </div>
                    ) : null}
                  </motion.div>
                </motion.div>
              ) : resultCode ? (
                <motion.div
                  key="result"
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  exit={{ opacity: 0 }}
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
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="mx-auto max-w-xl space-y-4 py-20 text-center"
                >
                  <h1 className="text-3xl font-semibold text-foreground sm:text-4xl">
                    Your Results
                  </h1>
                  <p className="text-base leading-relaxed text-foreground/70">
                    Your personalized results will appear here.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>

        <div className="fixed bottom-0 left-0 right-0 p-6 flex justify-center z-50 pointer-events-none">
          {(isStreaming || isLoading) && !isStreamError && !resultCode && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="flex items-center gap-2 rounded-full border border-foreground/10 bg-background/80 px-4 py-2 shadow-lg backdrop-blur-md text-xs font-medium text-foreground/60"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Most results generate in 60 seconds or less</span>
            </motion.div>
          )}
        </div>

        {displayAeryLogo ? (
          <div
            className={`flex flex-shrink-0 justify-center px-4 pb-6 pt-4 sm:px-8 ${
              // Hide border during loading to avoid visual conflict with floating badge
              isStreaming || (isLoading && !resultCode) ? '' : 'border-t border-foreground/10'
            }`}
          >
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
