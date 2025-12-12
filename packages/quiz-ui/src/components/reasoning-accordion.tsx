import { ChevronRight, Loader2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { parseReasoning } from '../lib/reasoning-parser';
import { TextShimmer } from './text-shimmer';

export type StreamStatus = 'idle' | 'streaming' | 'compiling' | 'complete' | 'error';

interface ReasoningAccordionProps {
  reasoningText: string | null;
  streamStatus: StreamStatus;
  isOpen: boolean;
  onToggle: () => void;
  isRedacted?: boolean;
}

function StreamingPingDot({ className }: { className?: string }) {
  return (
    <span className={`relative flex h-2 w-2 ${className ?? ''}`}>
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-muted-foreground/60" />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-muted-foreground" />
    </span>
  );
}

export function ReasoningAccordion({
  reasoningText,
  streamStatus,
  isOpen,
  onToggle,
  isRedacted = false,
}: ReasoningAccordionProps) {
  // Check for redacted content either via prop or content detection
  const isContentRedacted = isRedacted || reasoningText?.trim() === '[REDACTED]';

  // Track duration
  const [duration, setDuration] = useState<number>(0);
  const [startTime, setStartTime] = useState<number | null>(null);

  const steps = useMemo(() => {
    if (!reasoningText || isContentRedacted) return [];
    return parseReasoning(reasoningText);
  }, [reasoningText, isContentRedacted]);

  const isStreaming = streamStatus === 'streaming' || streamStatus === 'compiling';
  const isComplete = streamStatus === 'complete';

  // Timer logic
  useEffect(() => {
    if (streamStatus === 'streaming' && !startTime) {
      setStartTime(Date.now());
    } else if (streamStatus === 'idle' && !reasoningText) {
      setStartTime(null);
      setDuration(0);
    }
  }, [streamStatus, startTime, reasoningText]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isStreaming && startTime) {
      interval = setInterval(() => {
        setDuration((Date.now() - startTime) / 1000);
      }, 100);
    } else if (isComplete && startTime) {
      // Final update
      setDuration((Date.now() - startTime) / 1000);
    }
    return () => clearInterval(interval);
  }, [isStreaming, isComplete, startTime]);

  // If redacted AND complete, hide it entirely (don't show "Processing" on final report)
  if (isContentRedacted && isComplete) {
    return null;
  }

  // If redacted AND streaming/idle, show the "Processing" block
  if (isContentRedacted) {
    return (
      <div className="w-full max-w-3xl mb-6">
        <div className="flex w-full items-center gap-2 rounded-lg border border-foreground/10 bg-foreground/5 px-4 py-3 text-left text-sm font-medium text-foreground/70">
          <Loader2 className="h-4 w-4 animate-spin text-foreground/40" />
          <span>Processing your request...</span>
        </div>
      </div>
    );
  }

  if (!steps.length && !isStreaming) return null;

  const titleText =
    isComplete && duration > 0
      ? `Thought for ${duration.toFixed(1)} seconds`
      : `Thinking${isStreaming ? '...' : ''}`;

  return (
    <div className="w-full max-w-3xl mb-6 rounded-lg border border-foreground/10 bg-foreground/5 overflow-hidden transition-all">
      <button
        type="button"
        onClick={onToggle}
        className={`flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-medium text-foreground/70 transition-colors hover:bg-foreground/10 ${isOpen ? '' : 'rounded-lg'}`}
      >
        <motion.span
          animate={{ rotate: isOpen ? 90 : 0 }}
          transition={{ duration: 0.2 }}
          className="text-foreground/50"
        >
          <ChevronRight className="h-4 w-4" />
        </motion.span>
        <span>{titleText}</span>
        {isStreaming && <StreamingPingDot className="ml-auto" />}
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial="collapsed"
            animate="open"
            exit="collapsed"
            variants={{
              open: { height: 'auto', opacity: 1, transition: { duration: 0.4, ease: 'easeOut' } },
              collapsed: {
                height: 0,
                opacity: 0,
                transition: { duration: 0.8, ease: 'easeInOut' },
              },
            }}
            className="overflow-hidden bg-background border-t border-foreground/10"
          >
            <div className="px-4 py-4">
              <div className="space-y-4">
                {steps.map((step, index) => {
                  // Determine if this is the "active" step (the last one being streamed)
                  const isActive = isStreaming && index === steps.length - 1;

                  return (
                    <div
                      key={`${index}-${step.title?.substring(0, 10) || 'step'}`}
                      className="flex gap-3"
                    >
                      <div className="flex w-4 flex-col items-center self-stretch">
                        <span
                          className={[
                            'mt-[0.35rem] inline-flex h-2 w-2 rounded-full',
                            isActive ? 'bg-foreground/75' : 'bg-muted-foreground',
                          ].join(' ')}
                        />
                        <span className="mt-2 w-px flex-1 bg-border" />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        {step.title && (
                          <h4 className="text-sm font-semibold text-foreground/90 leading-snug !m-0">
                            {step.title}
                          </h4>
                        )}
                        {step.content && (
                          <div
                            className={`text-sm leading-relaxed text-foreground/70 whitespace-pre-wrap ${!step.title ? 'mt-0.5' : ''}`}
                          >
                            {step.content}
                            {isActive && (
                              <span className="inline-block w-1.5 h-3 ml-1 align-middle bg-muted-foreground animate-pulse" />
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Fallback if streaming but no steps parsed yet (e.g. very start) */}
                {steps.length === 0 && isStreaming && (
                  <div className="flex gap-3">
                    <div className="flex w-4 flex-col items-center self-stretch">
                      <StreamingPingDot className="mt-[0.35rem]" />
                      <span className="mt-2 w-px flex-1 bg-border" />
                    </div>
                    <TextShimmer className="text-sm" duration={2} spread={15}>
                      Preparing your response...
                    </TextShimmer>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
