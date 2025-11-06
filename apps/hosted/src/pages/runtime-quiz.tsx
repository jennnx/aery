import { api } from '@aery/backend/_generated/api';
import { ResultsScreen } from '@aery/quiz-ui/components/results-screen';
import { WelcomeScreen } from '@aery/quiz-ui/components/welcome-screen';
import { ChatThinking } from '@aery/ui/components/chat-thinking';
import { storageIdToImageUrl } from '@aery/ui/lib/image-processing';
import { useAction, useMutation, useQuery } from 'convex/react';
import * as React from 'react';
import { useParams } from 'react-router';
import { RuntimeQuizContent } from '@/components/runtime-quiz-content';
import { useHeightObserver } from '@/hooks/use-height-observer';
import { useIframeEmbed } from '@/hooks/use-iframe-embed';
import { useRuntimeQuizHandlers } from '@/hooks/use-runtime-quiz-handlers';
import {
  buildQuestionHistoryEntry,
  buildRuntimeQuizHistory,
} from '@/lib/build-runtime-quiz-history';
import { useQuizRuntimeStore } from '@/state/use-quiz-runtime';

// Helpers

function LoadingSurface() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-slate-100">
      <div className="rounded-3xl border border-slate-200 bg-white/90 p-8 shadow-lg backdrop-blur">
        <div className="flex flex-col items-center gap-4 text-center">
          <ChatThinking />
          <p className="text-sm font-medium text-slate-600">Loading quiz…</p>
        </div>
      </div>
    </div>
  );
}

function NotPublishedSurface() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-slate-100">
      <div className="space-y-3 rounded-3xl border border-slate-200 bg-white/90 p-8 text-center shadow-lg backdrop-blur">
        <h1 className="text-lg font-semibold text-slate-800">Not published</h1>
        <p className="text-sm text-slate-500">This quiz is not available right now.</p>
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
  const { isEmbedded, sendReady, sendHeight, sendSubmitted, sendError } = useIframeEmbed();
  const containerRef = React.useRef<HTMLDivElement>(null);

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

  // Track height changes and send to parent iframe
  useHeightObserver(containerRef, {
    onHeightChange: height => {
      if (isEmbedded) {
        sendHeight(height);
      }
    },
    debounceMs: 150,
  });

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

  if (phase === 'inProgress' && payload) {
    // Calculate completion state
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
      <div
        ref={containerRef}
        className={
          isEmbedded ? 'w-full' : 'h-[100dvh] min-h-[100dvh] pb-[env(safe-area-inset-bottom)]'
        }
      >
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
          composer={composer}
          showCompletionCta={showCompletionCta}
          onShowComplete={showResult}
          embedded={isEmbedded}
        />
      </div>
    );
  }

  if (phase === 'result' && payload) {
    return (
      <div
        ref={containerRef}
        className={
          isEmbedded ? 'w-full' : 'h-[100dvh] min-h-[100dvh] pb-[env(safe-area-inset-bottom)]'
        }
      >
        <ResultsScreen
          theme={payload.C.theme}
          businessLogoUrl={businessLogoUrl ?? undefined}
          businessLogoPlacement={payload.C.businessLogo?.placement}
          displayAeryLogo={payload.C.displayAeryLogo !== false}
          code={resultCode ?? undefined}
          isLoading={isGeneratingResult}
          embedded={isEmbedded}
        />
      </div>
    );
  }

  if (phase === 'welcome' && payload) {
    const welcomeConfig = payload.C.welcome;
    if (!welcomeConfig.enabled) {
      start();
      return null;
    }
    return (
      <div
        ref={containerRef}
        className={
          isEmbedded ? 'w-full' : 'h-[100dvh] min-h-[100dvh] pb-[env(safe-area-inset-bottom)]'
        }
      >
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
      </div>
    );
  }

  return <LoadingSurface />;
}
