import { api } from '@aery/backend/_generated/api';
import { ResultsScreen } from '@aery/quiz-ui/components/results-screen';
import { WelcomeScreen } from '@aery/quiz-ui/components/welcome-screen';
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

// Helpers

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

export default function RuntimeQuiz() {
  const { slug } = useParams();
  const data = useQuery(
    api.runtime.queries.getRuntimeReleaseBySlug,
    slug ? { slug } : { slug: undefined }
  );

  const payload = data?.payload;

  const phase = useQuizRuntimeStore(s => s.phase);
  const currentIndex = useQuizRuntimeStore(s => s.currentIndex);
  const answers = useQuizRuntimeStore(s => s.answers);
  const resultCode = useQuizRuntimeStore(s => s.resultCode);
  const isGeneratingResult = useQuizRuntimeStore(s => s.isGeneratingResult);
  const initialize = useQuizRuntimeStore(s => s.initialize);
  const start = useQuizRuntimeStore(s => s.start);
  const setAnswer = useQuizRuntimeStore(s => s.setAnswer);
  const next = useQuizRuntimeStore(s => s.next);
  const showResult = useQuizRuntimeStore(s => s.showResult);
  const generateAndRecordResult = useQuizRuntimeStore(s => s.generateAndRecordResult);

  // Iframe embed communication
  const { isEmbedded, sendReady, sendSubmitted, sendError } = useIframeEmbed();

  // Convex actions/mutations
  const generateResult = useAction(api.runtime.actions.generateQuizResult);
  const storeSubmission = useMutation(api.runtime.mutations.storeSubmission);
  const createSession = useMutation(api.runtime.mutations.createSession);
  const startSession = useMutation(api.runtime.mutations.startSession);
  const recordImpression = useMutation(api.runtime.mutations.recordImpression);

  const releaseId = data?.releaseId;
  const initializedFor = React.useRef<string | null>(null);
  const ensuredSessionFor = React.useRef<string | null>(null);
  const hasNotifiedReady = React.useRef(false);

  React.useEffect(() => {
    if (releaseId && payload && initializedFor.current !== releaseId) {
      initialize(payload);
      initializedFor.current = releaseId;
    }
  }, [releaseId, payload, initialize]);

  // Send ready signal when quiz is loaded and initialized
  React.useEffect(() => {
    if (isEmbedded && payload && !hasNotifiedReady.current) {
      sendReady();
      hasNotifiedReady.current = true;
    }
  }, [isEmbedded, payload, sendReady]);

  // Send error when quiz is not published
  React.useEffect(() => {
    if (data === null && isEmbedded) {
      sendError({ message: 'Quiz not published', code: 'QUIZ_NOT_FOUND' });
    }
  }, [data, isEmbedded, sendError]);

  // Record impression on first load per quiz and device (best-effort)
  React.useEffect(() => {
    if (!payload || !data?.quizId) return;
    const quizId = data.quizId;
    const key = `aery:impression:quiz:${quizId}`;
    if (ensuredSessionFor.current === quizId) return;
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
    ensuredSessionFor.current = quizId;
  }, [payload, data?.quizId, recordImpression]);

  // Generate quiz result and record submission when entering result phase
  React.useEffect(() => {
    if (phase === 'result' && !resultCode && !isGeneratingResult && releaseId) {
      generateAndRecordResult({
        releaseId,
        generateResult,
        storeSubmission,
      })
        .then(submissionId => {
          // Notify parent iframe that quiz was submitted
          if (isEmbedded && submissionId) {
            sendSubmitted({ submissionId });
          }
        })
        .catch(error => {
          // Notify parent iframe of error
          if (isEmbedded) {
            sendError({
              message: 'Failed to generate result',
              code: 'RESULT_GENERATION_FAILED',
            });
          }
          console.error('Failed to generate/record result:', error);
        });
    }
  }, [
    phase,
    resultCode,
    isGeneratingResult,
    releaseId,
    generateAndRecordResult,
    generateResult,
    storeSubmission,
    isEmbedded,
    sendSubmitted,
    sendError,
  ]);

  // Build handlers (must be called unconditionally, before early returns)
  const handlers = useRuntimeQuizHandlers({
    payload: payload ?? { Q: [] },
    currentIndex,
    answers,
    setAnswer,
    next,
    maybeMarkStart: () => {
      if (!releaseId) return;
      useQuizRuntimeStore.getState().markStartIfNeeded({
        releaseId,
        delivery: window.self === window.top ? 'hosted' : 'embed',
        createSession,
        startSession,
      });
    },
  });

  // Build history (must be called unconditionally, before early returns)
  const history = React.useMemo(
    () => (payload ? buildRuntimeQuizHistory(payload.Q, answers, currentIndex) : []),
    [answers, currentIndex, payload]
  );

  // Build messages (history + current question)
  const rendererMessages = React.useMemo(
    () => [
      ...history,
      ...(handlers.question ? [buildQuestionHistoryEntry(handlers.question)] : []),
    ],
    [history, handlers.question]
  );

  if (data === undefined) return <LoadingSurface />;
  if (data === null) return <NotPublishedSurface />;

  const assistantLogoUrl = storageIdToImageUrl(data.assistantLogoStorageId ?? null);
  const welcomeImageUrl =
    data.welcomeImageExternalUrl ?? storageIdToImageUrl(data.welcomeImageStorageId ?? null);
  const businessLogoUrl = storageIdToImageUrl(data.businessLogoStorageId ?? null);

  const containerClass = isEmbedded
    ? 'w-full h-full min-h-0 overflow-hidden'
    : 'h-[100dvh] min-h-[100dvh] pb-[env(safe-area-inset-bottom)]';

  return (
    <AnimatePresence mode="wait">
      {phase === 'welcome' && payload ? (
        <PageTransition key="welcome" className={containerClass}>
          {(() => {
            const welcomeConfig = payload.C.welcome;
            if (!welcomeConfig.enabled) {
              // Immediate start if welcome is disabled
              // We use a small effect to trigger start to avoid render-loop if possible,
              // but calling function in render is bad. However, if disabled, we shouldn't even be in 'welcome' phase ideally.
              // The store defaults to 'welcome'.
              // We can just render null and effect the start.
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
                  useQuizRuntimeStore.getState().markStartIfNeeded({
                    releaseId,
                    delivery: window.self === window.top ? 'hosted' : 'embed',
                    createSession,
                    startSession,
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
