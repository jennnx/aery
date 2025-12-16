import { ResultsScreen } from '@aery/quiz-ui/components/results-screen';
import { WelcomeScreen } from '@aery/quiz-ui/components/welcome-screen';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useMemo } from 'react';
import { useHydrateDraft } from '@/feature/quizzes/editor/hooks/use-hydrate-draft';
import { useQuizId } from '@/feature/quizzes/editor/hooks/use-quiz-id';
import { useQuizPreviewStore } from '@/feature/quizzes/editor/hooks/use-quiz-preview-store';
import { EmptyState } from '@/feature/quizzes/preview/components/empty-state';
import { PreviewHeader } from '@/feature/quizzes/preview/components/preview-header';
import { QuizPreviewContent } from '@/feature/quizzes/preview/components/quiz-preview-content';
import { SubmissionPreviewDialog } from '@/feature/quizzes/preview/components/submission-preview-dialog';
import { ValidationErrorScreen } from '@/feature/quizzes/preview/components/validation-error-screen';
import { useQuizPreviewData } from '@/feature/quizzes/preview/hooks/use-quiz-preview-data';
import { useQuizPreviewEffects } from '@/feature/quizzes/preview/hooks/use-quiz-preview-effects';
import { useQuizPreviewHandlers } from '@/feature/quizzes/preview/hooks/use-quiz-preview-handlers';
import {
  buildQuestionHistoryEntry,
  buildQuizHistory,
} from '@/feature/quizzes/preview/lib/build-quiz-history';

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

export default function QuizPreviewPage() {
  const quizId = useQuizId();
  useHydrateDraft(quizId);

  // Fetch and derive data
  const {
    payload,
    validationErrors,
    welcome,
    theme,
    assistantLogo,
    assistantLogoImageUrl,
    businessLogo,
    businessLogoImageUrl,
    showProgress,
    displayAeryLogo,
    resolvedWelcomeImageUrl,
    questions,
    quizMeta,
    previewUsageStatus,
  } = useQuizPreviewData();

  // Store selectors
  const phase = useQuizPreviewStore(s => s.phase);
  const currentIndex = useQuizPreviewStore(s => s.currentIndex);
  const answers = useQuizPreviewStore(s => s.answers);
  const resultCode = useQuizPreviewStore(s => s.resultCode);
  const isGeneratingResult = useQuizPreviewStore(s => s.isGeneratingResult);
  const start = useQuizPreviewStore(s => s.start);
  const showComplete = useQuizPreviewStore(s => s.showComplete);
  const reset = useQuizPreviewStore(s => s.reset);
  const submissionData = useQuizPreviewStore(s => s.submissionData);
  const leadScore = useQuizPreviewStore(s => s.leadScore);
  const notes = useQuizPreviewStore(s => s.notes);
  const hasRecordedSubmission = useQuizPreviewStore(s => s.hasRecordedSubmission);
  const resultGenerationMs = useQuizPreviewStore(s => s.resultGenerationMs);

  // Effects and input state (streaming state comes from hook, not store)
  const effectivePhase = phase ?? 'welcome';
  const {
    inputValue,
    setInputValue,
    retryStream,
    streamStatus,
    reasoningText,
    mdxText: rawMdxText,
  } = useQuizPreviewEffects({
    quizId,
    payload,
    questions,
    currentIndex,
    answers,
    phase: effectivePhase,
  });

  // Handlers
  const {
    question,
    model,
    validationError,
    clearValidationError,
    onPick,
    onToggle,
    onSubmit,
    onSkip,
  } = useQuizPreviewHandlers({
    questions,
    currentIndex,
    answers,
    inputValue,
    setInputValue,
    phase: effectivePhase,
  });

  // Wrap input change to clear validation error
  const handleInputChange = useCallback(
    (value: string) => {
      setInputValue(value);
      clearValidationError();
    },
    [setInputValue, clearValidationError]
  );

  // Build history
  const history = useMemo(
    () => buildQuizHistory(questions, answers, currentIndex),
    [answers, currentIndex, questions]
  );

  const rendererMessages = useMemo(() => {
    const isWelcome = phase === 'welcome';
    if (isWelcome) return [];
    const currentQ = question;
    return [...history, ...(currentQ ? [buildQuestionHistoryEntry(currentQ)] : [])];
  }, [phase, history, question]);

  // Calculate completion state
  const allQuestionsAnswered = answers.every(answer => answer !== undefined);
  const hasCompletedAllQuestions = currentIndex >= questions.length;
  const showCompletionCta = !!(
    phase === 'inProgress' &&
    hasCompletedAllQuestions &&
    allQuestionsAnswered &&
    payload
  );

  const handleShowComplete = useCallback(() => {
    showComplete();
  }, [showComplete]);

  const handleReset = useCallback(() => {
    setInputValue('');
    reset();
  }, [setInputValue, reset]);

  if (!payload) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-slate-100">
        <span className="text-sm text-slate-500">Loading preview…</span>
      </div>
    );
  }

  // Show validation errors if draft is invalid
  if (validationErrors && validationErrors.length > 0) {
    return (
      <ValidationErrorScreen
        quizId={quizId}
        quizTitle={quizMeta?.title}
        validationErrors={validationErrors}
      />
    );
  }

  const composer =
    phase === 'inProgress' && model && !showCompletionCta
      ? {
          model,
          inputValue,
          error: validationError ?? undefined,
          onInputChange: handleInputChange,
          onPick,
          onToggle,
          onSubmit,
          onSkip,
        }
      : undefined;

  return (
    <div className="flex h-[100dvh] min-h-[100dvh] flex-col bg-slate-100/80 pb-[env(safe-area-inset-bottom)]">
      <PreviewHeader quizId={quizId} quizTitle={quizMeta?.title} onReset={handleReset} />
      <main className="relative min-h-0 flex-1 overflow-hidden">
        <div className="relative h-full w-full">
          <AnimatePresence mode="wait">
            {welcome.enabled && phase === 'welcome' ? (
              <PageTransition key="welcome" className="h-full w-full">
                <WelcomeScreen
                  embedded={false}
                  config={welcome}
                  theme={theme}
                  businessLogoUrl={businessLogoImageUrl ?? undefined}
                  businessLogoPlacement={businessLogo?.placement}
                  imageUrl={resolvedWelcomeImageUrl ?? undefined}
                  onStart={start}
                  displayAeryLogo={displayAeryLogo}
                />
              </PageTransition>
            ) : phase === 'complete' ? (
              <PageTransition key="complete" className="h-full w-full">
                <ResultsScreen
                  theme={theme}
                  businessLogoUrl={businessLogoImageUrl ?? undefined}
                  businessLogoPlacement={businessLogo?.placement}
                  displayAeryLogo={displayAeryLogo}
                  code={resultCode ?? undefined}
                  isLoading={isGeneratingResult}
                  generationSeconds={
                    typeof resultGenerationMs === 'number' ? resultGenerationMs / 1000 : undefined
                  }
                  streamStatus={streamStatus}
                  reasoningText={reasoningText}
                  rawMdxText={rawMdxText}
                  onRetry={retryStream}
                />
              </PageTransition>
            ) : question || showCompletionCta ? (
              <PageTransition key="quiz" className="h-full w-full">
                <QuizPreviewContent
                  theme={theme}
                  showProgress={showProgress}
                  displayAeryLogo={displayAeryLogo}
                  businessLogoImageUrl={businessLogoImageUrl}
                  businessLogoPlacement={businessLogo?.placement}
                  assistantLogoImageUrl={assistantLogoImageUrl}
                  assistantLogo={assistantLogo ?? { type: 'none' }}
                  questions={questions}
                  currentIndex={currentIndex}
                  rendererMessages={rendererMessages}
                  composer={composer}
                  showCompletionCta={showCompletionCta}
                  previewUsageStatus={previewUsageStatus}
                  onShowComplete={handleShowComplete}
                />
              </PageTransition>
            ) : (
              <PageTransition key="empty" className="h-full w-full">
                <EmptyState />
              </PageTransition>
            )}
          </AnimatePresence>
        </div>
        {phase === 'complete' && hasRecordedSubmission && submissionData ? (
          <SubmissionPreviewDialog
            submissionData={submissionData}
            leadScore={typeof leadScore === 'number' ? leadScore : null}
            notes={notes}
          />
        ) : null}
      </main>
    </div>
  );
}
