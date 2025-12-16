import { useResultStream } from '@aery/ai/ui/use-result-stream';
import { api } from '@aery/backend/_generated/api';
import { ResultsScreen } from '@aery/quiz-ui/components/results-screen';
import { WelcomeScreen } from '@aery/quiz-ui/components/welcome-screen';
import type { Answer } from '@aery/types';
import { storageIdToImageUrl } from '@aery/ui/lib/image-processing';
import { useAction, useMutation, useQuery } from 'convex/react';
import { AnimatePresence, motion } from 'motion/react';
import * as React from 'react';
import { useParams } from 'react-router';
import { RuntimeQuizContent } from '@/components/runtime-quiz-content';
import { useIframeEmbed } from '@/hooks/use-iframe-embed';
import { useRuntimeQuizHandlers } from '@/hooks/use-runtime-quiz-handlers';
import {
  buildQuestionHistoryEntry,
  buildRuntimeQuizHistory,
} from '@/lib/build-runtime-quiz-history';
import { useQuizRuntimeStore } from '@/state/use-quiz-runtime';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function PageTransition({
  children,
  className,
  ...props
}: {
  children: React.ReactNode;
  className?: string;
} & React.ComponentProps<typeof motion.div>) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, filter: 'blur(4px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: -20, filter: 'blur(4px)' }}
      transition={{ duration: 0.5, ease: [0.2, 1, 0.4, 1] }} // "Swift out" curve
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

function LoadingSurface() {
  return (
    <div className="flex min-h-[100dvh] w-full items-center justify-center bg-[#fafafa]">
      <div className="flex flex-col items-center gap-4">
        <div className="relative h-12 w-12">
          <div className="absolute inset-0 rounded-full border-2 border-slate-200" />
          <div className="absolute inset-0 animate-spin rounded-full border-2 border-slate-800 border-t-transparent" />
        </div>
        <p className="text-sm font-medium text-slate-400 animate-pulse">Preparing experience...</p>
      </div>
    </div>
  );
}

function NotPublishedSurface() {
  return (
    <div className="flex min-h-[100dvh] w-full items-center justify-center bg-[#fafafa] p-4">
      <div className="max-w-sm text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
          <svg
            className="h-6 w-6 text-slate-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 15v2m0 0v2m0-2h2m-2 0H10m4.34-7a4.97 4.97 0 010 5.83 4.97 4.97 0 01-5.83 0 4.97 4.97 0 010-5.83z"
            />
          </svg>
        </div>
        <div className="space-y-1">
          <h1 className="text-lg font-semibold text-slate-900">Not available</h1>
          <p className="text-sm text-slate-500 leading-relaxed">
            This quiz is currently not published or has been removed.
          </p>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function RuntimeQuiz() {
  const { slug } = useParams();
  const data = useQuery(
    api.runtime.queries.getRuntimeReleaseBySlug,
    slug ? { slug } : { slug: undefined }
  );

  const payload = data?.payload;
  const releaseId = data?.releaseId;

  // ---------------------------------------------------------------------------
  // Store selectors
  // ---------------------------------------------------------------------------

  const phase = useQuizRuntimeStore(s => s.phase);
  const currentIndex = useQuizRuntimeStore(s => s.currentIndex);
  const answers = useQuizRuntimeStore(s => s.answers);
  const resultCode = useQuizRuntimeStore(s => s.resultCode);
  const isGeneratingResult = useQuizRuntimeStore(s => s.isGeneratingResult);
  const sessionId = useQuizRuntimeStore(s => s.sessionId);
  const initialize = useQuizRuntimeStore(s => s.initialize);
  const start = useQuizRuntimeStore(s => s.start);
  const setAnswer = useQuizRuntimeStore(s => s.setAnswer);
  const next = useQuizRuntimeStore(s => s.next);
  const showResult = useQuizRuntimeStore(s => s.showResult);
  const setStreamResult = useQuizRuntimeStore(s => s.setStreamResult);

  // ---------------------------------------------------------------------------
  // External hooks
  // ---------------------------------------------------------------------------

  const { isEmbedded, sendReady, sendSubmitted, sendError } = useIframeEmbed();
  const storeSubmission = useMutation(api.runtime.mutations.storeSubmission);
  const createSession = useMutation(api.runtime.mutations.createSession);
  const recordImpression = useMutation(api.runtime.mutations.recordImpression);
  const compileMdxAction = useAction(api.leads.actions.compileMdxForResult);

  // ---------------------------------------------------------------------------
  // Compile MDX wrapper (injected dependency)
  // ---------------------------------------------------------------------------

  const compileMdx = React.useCallback(
    async (content: string) => {
      return compileMdxAction({ markdownContent: content });
    },
    [compileMdxAction]
  );

  // ---------------------------------------------------------------------------
  // Normalize answers (use ref to avoid recreating on every render)
  // ---------------------------------------------------------------------------

  const normalizedAnswersRef = React.useRef<Array<Answer | null>>([]);
  normalizedAnswersRef.current = answers.map(a => (a === undefined ? null : a));

  // ---------------------------------------------------------------------------
  // Streaming callbacks
  // ---------------------------------------------------------------------------

  const handleStreamComplete = React.useCallback(
    (result: { code: string; reasoningText: string; mdxText: string }) => {
      setStreamResult({ code: result.code });
    },
    [setStreamResult]
  );

  const handleStreamError = React.useCallback(
    (error: Error) => {
      console.error('Stream error:', error);
      if (isEmbedded) {
        sendError({
          message: 'Failed to generate result',
          code: 'RESULT_GENERATION_FAILED',
        });
      }
    },
    [isEmbedded, sendError]
  );

  // ---------------------------------------------------------------------------
  // Result streaming hook (shared from @aery/ai/ui)
  // ---------------------------------------------------------------------------

  const base = import.meta.env?.VITE_CONVEX_REQUEST_URL as string | undefined;
  if (!base) throw new Error('VITE_CONVEX_REQUEST_URL is missing. Set it.');

  const {
    status: streamStatus,
    reasoningText,
    mdxText: rawMdxText,
    resultCode: hookResultCode,
    startGeneration,
    ready: streamReady,
  } = useResultStream({
    baseUrl: base,
    mode: 'runtime',
    releaseId,
    sessionId,
    answers: normalizedAnswersRef.current,
    compileMdx,
    onComplete: handleStreamComplete,
    onError: handleStreamError,
  });

  // ---------------------------------------------------------------------------
  // Refs
  // ---------------------------------------------------------------------------

  const initializedForRef = React.useRef<string | null>(null);
  const ensuredSessionForRef = React.useRef<string | null>(null);
  const hasNotifiedReadyRef = React.useRef(false);
  const hasStoredSubmissionRef = React.useRef(false);
  const hasStartedRef = React.useRef(false);

  // ---------------------------------------------------------------------------
  // Initialize store when release loads
  // ---------------------------------------------------------------------------

  React.useEffect(() => {
    if (releaseId && payload && initializedForRef.current !== releaseId) {
      initialize(payload);
      initializedForRef.current = releaseId;
    }
  }, [releaseId, payload, initialize]);

  // ---------------------------------------------------------------------------
  // Iframe embed communication
  // ---------------------------------------------------------------------------

  // Send ready signal when quiz is loaded and initialized
  React.useEffect(() => {
    if (isEmbedded && payload && !hasNotifiedReadyRef.current) {
      sendReady();
      hasNotifiedReadyRef.current = true;
    }
  }, [isEmbedded, payload, sendReady]);

  // Send error when quiz is not published
  React.useEffect(() => {
    if (data === null && isEmbedded) {
      sendError({ message: 'Quiz not published', code: 'QUIZ_NOT_FOUND' });
    }
  }, [data, isEmbedded, sendError]);

  // ---------------------------------------------------------------------------
  // Record impression on first load per quiz and device (best-effort)
  // ---------------------------------------------------------------------------

  React.useEffect(() => {
    if (!payload || !data?.quizId) return;
    const quizId = data.quizId;
    const key = `aery:impression:quiz:${quizId}`;
    if (ensuredSessionForRef.current === quizId) return;
    const seen = (() => {
      try {
        return typeof localStorage !== 'undefined' && localStorage.getItem(key) === '1';
      } catch {
        return false;
      }
    })();
    const deviceId = (() => {
      try {
        const dk = 'aery:deviceId';
        const existing = typeof localStorage !== 'undefined' ? localStorage.getItem(dk) : null;
        if (existing && existing.length > 0) return existing;
        const fresh = crypto.randomUUID();
        if (typeof localStorage !== 'undefined') localStorage.setItem(dk, fresh);
        return fresh;
      } catch {
        return `anon-${Math.random().toString(36).slice(2)}`;
      }
    })();
    const doRecord = async () => {
      try {
        await recordImpression({ quizId, deviceId });
      } catch {
        // ignore
      }
    };
    if (!seen) {
      void doRecord();
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(key, '1');
      } catch {}
    }
    ensuredSessionForRef.current = quizId;
  }, [payload, data?.quizId, recordImpression]);

  // ---------------------------------------------------------------------------
  // Submission recording (drives off hook's "complete" state)
  // ---------------------------------------------------------------------------

  // Reset submission flag when leaving result phase
  React.useEffect(() => {
    if (phase !== 'result') {
      hasStoredSubmissionRef.current = false;
    }
  }, [phase]);

  // Record submission when streaming completes
  React.useEffect(() => {
    if (hasStoredSubmissionRef.current) return;
    if (phase !== 'result') return;
    if (streamStatus !== 'complete') return;
    if (!releaseId) return;
    if (!rawMdxText || rawMdxText.trim().length === 0) return;
    if (!hookResultCode) return;

    hasStoredSubmissionRef.current = true;

    // Ensure store has the compiled result code for rendering
    setStreamResult({ code: hookResultCode });

    // Record submission (best-effort)
    void (async () => {
      try {
        const delivery =
          useQuizRuntimeStore.getState().delivery ??
          (window.self === window.top ? 'hosted' : 'embed');

        if (!useQuizRuntimeStore.getState().sessionId) {
          try {
            await useQuizRuntimeStore.getState().createSessionIfNeeded({
              releaseId,
              delivery,
              createSession,
            });
          } catch {
            // ignore: session is telemetry only; do not block lead capture
          }
        }

        const ensuredSessionId = useQuizRuntimeStore.getState().sessionId;
        const currentAnswers = normalizedAnswersRef.current;

        const submissionId = await storeSubmission({
          submission: {
            flow: 'hosted',
            releaseId,
            ...(ensuredSessionId ? { sessionId: ensuredSessionId } : {}),
            delivery,
            answers: currentAnswers,
            resultMdx: rawMdxText,
          },
        });

        useQuizRuntimeStore.setState({ hasRecordedSubmission: true });
        if (isEmbedded && submissionId) {
          sendSubmitted({ submissionId });
        }
      } catch (error) {
        console.error('Failed to record submission:', error);
        hasStoredSubmissionRef.current = false;
      }
    })();
  }, [
    phase,
    streamStatus,
    releaseId,
    rawMdxText,
    hookResultCode,
    isEmbedded,
    sendSubmitted,
    createSession,
    storeSubmission,
    setStreamResult,
  ]);

  // ---------------------------------------------------------------------------
  // Start streaming when entering result phase
  // ---------------------------------------------------------------------------

  React.useEffect(() => {
    if (
      phase === 'result' &&
      streamStatus === 'idle' &&
      streamReady &&
      releaseId &&
      !hasStartedRef.current
    ) {
      hasStartedRef.current = true;
      startGeneration();
    }
  }, [phase, streamStatus, streamReady, releaseId, startGeneration]);

  // Reset the started flag when phase changes away from result
  React.useEffect(() => {
    if (phase !== 'result') {
      hasStartedRef.current = false;
    }
  }, [phase]);

  // ---------------------------------------------------------------------------
  // Handlers (must be called unconditionally, before early returns)
  // ---------------------------------------------------------------------------

  const handlers = useRuntimeQuizHandlers({
    payload: payload ?? { Q: [] },
    currentIndex,
    answers,
    setAnswer,
    next,
    maybeCreateSession: () => {
      if (!releaseId) return;
      useQuizRuntimeStore.getState().createSessionIfNeeded({
        releaseId,
        delivery: window.self === window.top ? 'hosted' : 'embed',
        createSession,
      });
    },
  });

  // ---------------------------------------------------------------------------
  // Build history (must be called unconditionally, before early returns)
  // ---------------------------------------------------------------------------

  const history = React.useMemo(
    () => (payload ? buildRuntimeQuizHistory(payload.Q, answers, currentIndex) : []),
    [answers, currentIndex, payload]
  );

  const rendererMessages = React.useMemo(
    () => [
      ...history,
      ...(handlers.question ? [buildQuestionHistoryEntry(handlers.question)] : []),
    ],
    [history, handlers.question]
  );

  // ---------------------------------------------------------------------------
  // Early returns
  // ---------------------------------------------------------------------------

  if (data === undefined) return <LoadingSurface />;
  if (data === null) return <NotPublishedSurface />;

  // ---------------------------------------------------------------------------
  // Derived values
  // ---------------------------------------------------------------------------

  const assistantLogoUrl = storageIdToImageUrl(data.assistantLogoStorageId ?? null);
  const welcomeImageUrl =
    data.welcomeImageExternalUrl ?? storageIdToImageUrl(data.welcomeImageStorageId ?? null);
  const businessLogoUrl = storageIdToImageUrl(data.businessLogoStorageId ?? null);

  const containerClass = isEmbedded
    ? 'w-full h-full min-h-0 overflow-hidden'
    : 'h-[100dvh] min-h-[100dvh] pb-[env(safe-area-inset-bottom)]';

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <AnimatePresence mode="wait">
      {phase === 'welcome' && payload ? (
        <PageTransition key="welcome" className={containerClass}>
          {(() => {
            const welcomeConfig = payload.C.welcome;
            if (!welcomeConfig.enabled) {
              // Immediate start if welcome is disabled
              setTimeout(() => {
                if (useQuizRuntimeStore.getState().phase === 'welcome') {
                  start();
                }
              }, 0);
              return null;
            }
            return (
              <WelcomeScreen
                embedded={isEmbedded}
                config={welcomeConfig}
                theme={payload.C.theme}
                businessLogoUrl={businessLogoUrl ?? undefined}
                businessLogoPlacement={payload.C.businessLogo?.placement}
                imageUrl={welcomeImageUrl ?? undefined}
                onStart={() => {
                  start();
                  if (!releaseId) return;
                  useQuizRuntimeStore.getState().createSessionIfNeeded({
                    releaseId,
                    delivery: window.self === window.top ? 'hosted' : 'embed',
                    createSession,
                  });
                }}
                displayAeryLogo={payload.C.displayAeryLogo !== false}
              />
            );
          })()}
        </PageTransition>
      ) : phase === 'inProgress' && payload ? (
        <PageTransition key="quiz" className={containerClass}>
          {(() => {
            const allQuestionsAnswered = answers.every(answer => answer !== undefined);
            const hasCompletedAllQuestions = currentIndex >= payload.Q.length;
            const showCompletionCta = hasCompletedAllQuestions && allQuestionsAnswered;

            const composer =
              !showCompletionCta && handlers.question && handlers.model
                ? {
                    model: handlers.model,
                    inputValue: handlers.inputValue,
                    error: handlers.validationError ?? undefined,
                    onInputChange: handlers.setInputValue,
                    onPick: handlers.onPick,
                    onToggle: handlers.onToggle,
                    onSubmit: handlers.onSubmit,
                    onSkip: handlers.onSkip,
                  }
                : undefined;

            return (
              <RuntimeQuizContent
                theme={payload.C.theme}
                showProgress={payload.C.showProgress !== false}
                displayAeryLogo={payload.C.displayAeryLogo !== false}
                businessLogoImageUrl={businessLogoUrl ?? null}
                businessLogoPlacement={payload.C.businessLogo?.placement}
                assistantLogoImageUrl={assistantLogoUrl ?? null}
                assistantLogo={payload.C.assistantLogo}
                questions={payload.Q}
                currentIndex={currentIndex}
                rendererMessages={rendererMessages}
                disableMobileSpacer={isEmbedded}
                composer={composer}
                showCompletionCta={showCompletionCta}
                onShowComplete={showResult}
                embedded={isEmbedded}
              />
            );
          })()}
        </PageTransition>
      ) : phase === 'result' && payload ? (
        <PageTransition key="result" className={containerClass}>
          <ResultsScreen
            theme={payload.C.theme}
            businessLogoUrl={businessLogoUrl ?? undefined}
            businessLogoPlacement={payload.C.businessLogo?.placement}
            displayAeryLogo={payload.C.displayAeryLogo !== false}
            code={resultCode ?? undefined}
            isLoading={isGeneratingResult}
            embedded={isEmbedded}
            streamStatus={streamStatus}
            reasoningText={reasoningText}
            rawMdxText={rawMdxText}
          />
        </PageTransition>
      ) : (
        <motion.div key="loading" exit={{ opacity: 0 }}>
          <LoadingSurface />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
