// biome-ignore-all lint/suspicious/noArrayIndexKey: marketing component with static array list ordering
import { api } from '@aery/backend/_generated/api';

import { QuestionImages } from '@aery/quiz-ui/components/question-images';
import { type QuizChatMessage, QuizRenderer } from '@aery/quiz-ui/components/quiz-renderer';
import { ResultsScreen } from '@aery/quiz-ui/components/results-screen';
import { WelcomeScreen } from '@aery/quiz-ui/components/welcome-screen';
import { buildQuestionRenderModel } from '@aery/quiz-ui/models/question-render-model';
import type { Answer, MultiAnswer, QuestionRelease, QuizReleasePayload } from '@aery/types';
import { isQuestionSkippable, NumberInputSchema, validateAnswerForQuestion } from '@aery/types';
import type { ChatOption } from '@aery/ui/components/chat-options';
import { ChatThinking } from '@aery/ui/components/chat-thinking';
import { storageIdToImageUrl } from '@aery/ui/lib/image-processing';
import { useAction, useMutation, useQuery } from 'convex/react';
import * as React from 'react';
import { useParams } from 'react-router';
import { useHeightObserver } from '@/hooks/use-height-observer';
import { useIframeEmbed } from '@/hooks/use-iframe-embed';
import { getCurrentQuestion, useQuizRuntimeStore } from '@/state/use-quiz-runtime';

// Helpers

function LoadingSurface() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100">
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
    <div className="flex min-h-screen items-center justify-center bg-slate-100">
      <div className="space-y-3 rounded-3xl border border-slate-200 bg-white/90 p-8 text-center shadow-lg backdrop-blur">
        <h1 className="text-lg font-semibold text-slate-800">Not published</h1>
        <p className="text-sm text-slate-500">This quiz is not available right now.</p>
      </div>
    </div>
  );
}

function buildQuestionHistoryEntry(question: QuestionRelease): QuizChatMessage {
  return {
    id: `assistant-${question.id}`,
    role: 'assistant',
    content: (
      <div className="space-y-4">
        {/* QuestionRelease text */}
        <div className="space-y-1">
          <p className="text-foreground text-[0.95rem] leading-relaxed font-semibold">
            {question.prompt}
          </p>
          {question.hintText ? (
            <p className="text-foreground/70 text-sm leading-relaxed">{question.hintText}</p>
          ) : null}
        </div>

        {/* QuestionRelease images */}
        <QuestionImages images={question.images} />
      </div>
    ),
  };
}

function formatAnswerForHistory(question: QuestionRelease, answer: Answer | null) {
  if (answer === null) {
    return <span className="text-foreground/60 italic">Skipped</span>;
  }
  if (question.type === 'single') {
    if (typeof answer === 'object' && !Array.isArray(answer) && 'source' in answer) {
      if (answer.source === 'custom') return <span>{answer.text}</span>;
      const option = question.options.find(
        (opt: { id: string; label: string }) => opt.id === answer.optionId
      );
      return <span>{option ? option.label : 'Selected option'}</span>;
    }
    return <span>{String(answer)}</span>;
  }
  if (question.type === 'multi') {
    if (!Array.isArray(answer)) return <span>{String(answer)}</span>;
    if (answer.length === 0)
      return <span className="text-foreground/60 italic">Nothing selected</span>;
    return (
      <div className="space-y-1">
        {answer.map((entry, idx) => {
          if (entry.source === 'custom') {
            return (
              <div key={`custom-${idx}`} className="flex items-center gap-2">
                <span className="bg-[var(--chat-accent-foreground)] h-1.5 w-1.5 rounded-full" />
                <span>{entry.text}</span>
              </div>
            );
          }
          const opt = question.options.find(
            (o: { id: string; label: string }) => o.id === entry.optionId
          );
          return (
            <div key={entry.optionId} className="flex items-center gap-2">
              <span className="bg-[var(--chat-accent-foreground)] h-1.5 w-1.5 rounded-full" />
              <span>{opt ? opt.label : 'Selected option'}</span>
            </div>
          );
        })}
      </div>
    );
  }
  return <span>{String(answer)}</span>;
}

function InProgressSurface({
  payload,
  assistantLogoUrl,
  businessLogoUrl,
  currentIndex,
  answers,
  setAnswer,
  next,
  showResult,
  maybeMarkStart,
  embedded,
}: {
  payload: QuizReleasePayload;
  assistantLogoUrl?: string;
  businessLogoUrl?: string;
  currentIndex: number;
  answers: Array<Answer | null>;
  setAnswer: (index: number, answer: Answer | null) => void;
  next: () => void;
  showResult: () => void;
  maybeMarkStart: () => void;
  embedded: boolean;
}) {
  const q = getCurrentQuestion(payload, currentIndex);
  const [inputRaw, setInputRaw] = React.useState('');

  React.useEffect(() => {
    if (!q) return;
    const existing = answers[currentIndex];
    if (existing === null || existing === undefined) {
      setInputRaw('');
      return;
    }
    if (q.type === 'text' || q.type === 'likert' || q.type === 'number') {
      setInputRaw(String(existing));
      return;
    }
    if (
      q.type === 'single' &&
      typeof existing === 'object' &&
      !Array.isArray(existing) &&
      existing.source === 'custom'
    ) {
      setInputRaw(existing.text);
      return;
    }
    setInputRaw('');
  }, [q, answers, currentIndex]);

  const allowSkip = q ? isQuestionSkippable(q) : false;

  const model = React.useMemo(() => {
    if (!q) return null;
    return buildQuestionRenderModel({
      question: q,
      answer: answers[currentIndex],
      allowSkip,
      disabled: false,
    });
  }, [q, answers, currentIndex, allowSkip]);

  const history = React.useMemo(() => {
    const items: Array<QuizChatMessage> = [];
    for (let i = 0; i < currentIndex; i += 1) {
      const answeredQuestion = payload.Q[i];
      if (!answeredQuestion) continue;
      items.push(buildQuestionHistoryEntry(answeredQuestion));
      const answerValue = answers[i];
      let recordedAnswer: Answer | null = null;
      if (answerValue !== undefined) {
        recordedAnswer = answerValue;
      }
      items.push({
        id: `user-${answeredQuestion.id}`,
        role: 'user',
        content: formatAnswerForHistory(answeredQuestion, recordedAnswer),
      });
    }
    return items;
  }, [answers, currentIndex, payload.Q]);

  const messages = React.useMemo(
    () => [...history, ...(q ? [buildQuestionHistoryEntry(q)] : [])],
    [history, q]
  );

  const onPick = React.useCallback(
    (opt: ChatOption) => {
      if (!q || q.type !== 'single') return;
      maybeMarkStart();
      setAnswer(currentIndex, { source: 'option', optionId: opt.id });
      next();
    },
    [q, currentIndex, setAnswer, next, maybeMarkStart]
  );

  const onToggle = React.useCallback(
    (opt: ChatOption) => {
      if (!q || q.type !== 'multi') return;
      const current = answers[currentIndex];
      const selectedArr: MultiAnswer = Array.isArray(current) ? [...current] : [];
      const exists = selectedArr.some(e => e.source === 'option' && e.optionId === opt.id);
      const nextArr: MultiAnswer = exists
        ? (selectedArr.filter(
            (e: { source: string; optionId?: string }) =>
              !(e.source === 'option' && e.optionId === opt.id)
          ) as MultiAnswer)
        : [...selectedArr, { source: 'option' as const, optionId: opt.id }];
      setAnswer(currentIndex, nextArr.length === 0 ? null : nextArr);
    },
    [q, currentIndex, setAnswer, answers]
  );

  const onSubmit = React.useCallback(
    (directValue?: string) => {
      if (!q) return;
      if (q.type === 'single') {
        const trimmed = inputRaw.trim();
        if (!q.allowCustomInput || trimmed.length === 0) return;
        const validation = validateAnswerForQuestion(q, {
          source: 'custom',
          text: trimmed,
        });
        if (!validation.valid) return;
        maybeMarkStart();
        setAnswer(currentIndex, validation.normalized);
        next();
        return;
      }
      if (q.type === 'text') {
        const value = inputRaw.trim();
        if (value.length === 0) {
          if (allowSkip) next();
          return;
        }
        const result = validateAnswerForQuestion(q, value);
        if (!result.valid) return;
        maybeMarkStart();
        setAnswer(currentIndex, result.normalized);
        next();
        return;
      }
      if (q.type === 'number' || q.type === 'likert') {
        // Use directValue if provided (from click/keyboard), otherwise use inputRaw (from typing)
        const valueToUse =
          directValue !== undefined && typeof directValue === 'string' ? directValue : inputRaw;
        if (valueToUse.trim() === '') {
          if (allowSkip) next();
          return;
        }
        const parsed = NumberInputSchema.safeParse(valueToUse);
        if (!parsed.success) return;
        const value = parsed.data;
        if (!(typeof value === 'number' && Number.isFinite(value))) return;
        const result = validateAnswerForQuestion(q, value);
        if (!result.valid) return;
        maybeMarkStart();
        setAnswer(currentIndex, result.normalized);
        next();
        return;
      }
      if (q.type === 'multi') {
        const currentValue = answers[currentIndex];
        const selected = currentValue === undefined ? null : currentValue;
        const base: Answer | null = Array.isArray(selected)
          ? (selected.slice() as MultiAnswer)
          : null;
        const trimmed = inputRaw.trim();
        const augmented = (() => {
          if (!q.allowCustomInput) return base;
          if (trimmed.length === 0) return base;
          const arr = Array.isArray(base) ? base.slice() : [];
          arr.push({ source: 'custom', text: trimmed });
          return arr as Answer;
        })();

        if (q.allowCustomInput && trimmed.length > 0) {
          const withCustom = validateAnswerForQuestion(q, augmented);
          if (!withCustom.valid) return;
          maybeMarkStart();
          setAnswer(currentIndex, withCustom.normalized);
          next();
          return;
        }

        const validation = validateAnswerForQuestion(q, selected);
        if (!validation.valid) return;
        maybeMarkStart();
        setAnswer(currentIndex, validation.normalized);
        next();
      }
    },
    [q, inputRaw, allowSkip, next, setAnswer, currentIndex, answers, maybeMarkStart]
  );

  const onSkip = React.useCallback(() => {
    if (!(q && allowSkip)) return;
    setAnswer(currentIndex, null);
    next();
  }, [q, allowSkip, setAnswer, currentIndex, next]);

  // Check if we've completed all questions
  // After answering the last question, currentIndex will be >= questions.length
  const allQuestionsAnswered = answers.every(answer => answer !== undefined);
  const hasCompletedAllQuestions = currentIndex >= payload.Q.length;
  const showCompletionCta = hasCompletedAllQuestions && allQuestionsAnswered;

  if (!showCompletionCta && !(q && model)) return null;

  return (
    <QuizRenderer
      theme={payload.C.theme}
      logoUrl={assistantLogoUrl}
      assistantLogo={payload.C.assistantLogo}
      businessLogoUrl={businessLogoUrl}
      businessLogoPlacement={payload.C.businessLogo?.placement}
      messages={messages}
      progress={{
        currentIndex,
        total: payload.Q.length,
        visible: payload.C.showProgress !== false,
      }}
      composer={
        !showCompletionCta && q && model
          ? {
              model,
              inputValue: inputRaw,
              onInputChange: setInputRaw,
              onPick,
              onToggle,
              onSubmit,
              onSkip,
            }
          : undefined
      }
      completionCta={showCompletionCta ? { onClick: showResult } : undefined}
      surfaceProps={{
        className: embedded ? 'w-full' : 'h-full w-full',
        heightClassName: embedded ? 'h-auto' : undefined,
        scrollContent: embedded ? false : undefined,
      }}
      displayAeryLogo={payload.C.displayAeryLogo !== false}
    />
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

  if (data === undefined) return <LoadingSurface />;
  if (data === null) return <NotPublishedSurface />;

  const assistantLogoUrl = storageIdToImageUrl(data.assistantLogoStorageId ?? null);
  const welcomeImageUrl =
    data.welcomeImageExternalUrl ?? storageIdToImageUrl(data.welcomeImageStorageId ?? null);
  const businessLogoUrl = storageIdToImageUrl(data.businessLogoStorageId ?? null);

  if (phase === 'inProgress' && payload) {
    return (
      <div ref={containerRef} className={isEmbedded ? 'w-full' : 'h-screen min-h-screen'}>
        <InProgressSurface
          payload={payload}
          assistantLogoUrl={assistantLogoUrl ?? undefined}
          businessLogoUrl={businessLogoUrl ?? undefined}
          currentIndex={currentIndex}
          answers={answers}
          setAnswer={setAnswer}
          next={next}
          showResult={showResult}
          maybeMarkStart={() => {
            if (!releaseId) return;
            useQuizRuntimeStore.getState().markStartIfNeeded({
              releaseId,
              delivery: window.self === window.top ? 'hosted' : 'embed',
              createSession,
              startSession,
            });
          }}
          embedded={isEmbedded}
        />
      </div>
    );
  }

  if (phase === 'result' && payload) {
    return (
      <div ref={containerRef} className={isEmbedded ? 'w-full' : 'h-screen min-h-screen'}>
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
      <div ref={containerRef} className={isEmbedded ? 'w-full' : 'h-screen min-h-screen'}>
        <WelcomeScreen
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
          surfaceProps={{
            className: isEmbedded ? 'w-full' : 'h-full w-full',
            heightClassName: isEmbedded ? 'h-auto' : undefined,
            scrollContent: isEmbedded ? false : undefined,
          }}
          displayAeryLogo={payload.C.displayAeryLogo !== false}
        />
      </div>
    );
  }

  return <LoadingSurface />;
}
