import { api } from '@aery/backend/_generated/api';
import { BusinessLogoHeader } from '@aery/quiz-ui/components/business-logo-header';
import { AssistantMessage, UserMessage } from '@aery/quiz-ui/components/message';
import { QuestionComposer } from '@aery/quiz-ui/components/question-composer';
import { QuestionImages } from '@aery/quiz-ui/components/question-images';
import {
  Quiz,
  QuizAeryBadge,
  QuizContent,
  QuizFooter,
  QuizHeader,
  QuizMessages,
  QuizProgress,
} from '@aery/quiz-ui/components/quiz-layout';
import { ResultsScreen } from '@aery/quiz-ui/components/results-screen';
import { WelcomeScreen } from '@aery/quiz-ui/components/welcome-screen';
import { buildQuestionRenderModel } from '@aery/quiz-ui/models/question-render-model';
import type { Answer, MultiAnswer, QuestionDraft, QuestionRelease } from '@aery/types';
import {
  DEFAULT_QUIZ_THEME,
  isQuestionSkippable,
  NumberInputSchema,
  validateAnswerForQuestion,
  validateDraftAsRelease,
} from '@aery/types';
import { Alert, AlertDescription } from '@aery/ui/components/alert';
import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import type { ChatOption } from '@aery/ui/components/chat-options';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@aery/ui/components/dialog';
import { Item, ItemContent, ItemDescription, ItemTitle } from '@aery/ui/components/item';
import { toast } from '@aery/ui/components/sonner';
import { useAction, useMutation, useQuery } from 'convex/react';
import { AlertTriangle, ArrowLeft, ArrowRight, Info, RefreshCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Link } from 'react-router';
import { useHydrateDraft } from '@/feature/quizzes/editor/hooks/use-hydrate-draft';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useQuizId } from '@/feature/quizzes/editor/hooks/use-quiz-id';
import { useQuizPreviewStore } from '@/feature/quizzes/editor/hooks/use-quiz-preview-store';
import { useStorageUrl } from '@/hooks/use-storage-url';
import { formatValidationError } from '@/lib/format-validation-error';
import { getWelcomeImageSources } from '@/lib/quiz-welcome-utils';

type QuizMessage = {
  id: string;
  role: 'assistant' | 'user';
  content: React.ReactNode;
};

function buildQuestionHistoryEntry(question: QuestionDraft): QuizMessage {
  return {
    id: `assistant-${question.id}`,
    role: 'assistant',
    content: (
      <div className="space-y-4">
        {/* Question text */}
        <div className="space-y-1">
          <p className="text-foreground rounded-none text-[0.95rem] leading-relaxed font-semibold">
            {question.prompt}
          </p>
          {question.hintText ? (
            <p className="text-foreground/70 text-sm leading-relaxed">{question.hintText}</p>
          ) : null}
        </div>

        {/* Question images */}
        <QuestionImages images={question.images} />
      </div>
    ),
  };
}

function formatAnswerForHistory(question: QuestionDraft, answer: Answer | null) {
  if (answer === null) {
    return <span className="text-foreground/60 italic">Skipped</span>;
  }

  if (question.type === 'single') {
    if (typeof answer === 'number' || typeof answer === 'string') {
      return <span>{String(answer)}</span>;
    }
    if (Array.isArray(answer)) {
      return (
        <span>
          {answer.map(entry => ('text' in entry ? entry.text : entry.optionId)).join(', ')}
        </span>
      );
    }
    if ('source' in answer) {
      if (answer.source === 'custom') {
        return <span>{answer.text}</span>;
      }
      const option = question.options.find(opt => opt.id === answer.optionId);
      return <span>{option ? option.label : 'Selected option'}</span>;
    }
  }

  if (question.type === 'multi') {
    if (!Array.isArray(answer)) return <span>{String(answer ?? '')}</span>;
    if (answer.length === 0)
      return <span className="text-foreground/60 italic">Nothing selected</span>;
    return (
      <div className="space-y-1">
        {answer.map((entry, idx) => {
          if (entry.source === 'custom') {
            return (
              <div key={`${question.id}-custom-${idx}`} className="flex items-center gap-2">
                <span className="bg-foreground/60 h-1.5 w-1.5 rounded-full" />
                <span>{entry.text}</span>
              </div>
            );
          }
          const opt = question.options.find(o => o.id === entry.optionId);
          return (
            <div key={entry.optionId} className="flex items-center gap-2">
              <span className="bg-foreground/60 h-1.5 w-1.5 rounded-full" />
              <span>{opt ? opt.label : 'Selected option'}</span>
            </div>
          );
        })}
      </div>
    );
  }

  if (question.type === 'likert' || question.type === 'number') {
    return <span>{String(answer)}</span>;
  }

  if (question.type === 'text') {
    return <span>{String(answer)}</span>;
  }

  return <span>{String(answer)}</span>;
}

export default function QuizPreviewPage() {
  const quizId = useQuizId();
  useHydrateDraft(quizId);

  const draft = useQuizDraftStore(s => s.draft);

  // Validate draft as release - re-runs when draft changes
  const validation = useMemo(() => {
    if (!draft) return null;
    return validateDraftAsRelease(draft);
  }, [draft]);

  // Extract validated payload or errors
  const payload = validation?.ok ? validation.payload : null;
  const validationErrors = validation?.ok === false ? validation.errors : null;

  // Work with validated payload only (not draft)
  const welcome = useMemo(() => {
    if (!payload)
      return {
        enabled: false,
        title: '',
        subtitle: '',
        ctaLabel: '',
        image: null,
      };
    return payload.C.welcome;
  }, [payload]);

  const theme = payload?.C.theme ?? DEFAULT_QUIZ_THEME;
  const assistantLogo = payload?.C.assistantLogo;
  const assistantLogoStorageId =
    assistantLogo?.type === 'image' ? (assistantLogo.imageStorageId ?? null) : null;
  const businessLogo = payload?.C.businessLogo;
  const showProgress = payload?.C.showProgress ?? true;
  const displayAeryLogo = payload?.C.displayAeryLogo ?? true;
  const assistantLogoImageUrl = useStorageUrl(assistantLogoStorageId);
  const businessLogoImageUrl = useStorageUrl(
    businessLogo?.enabled && businessLogo?.imageStorageId ? businessLogo.imageStorageId : null
  );
  const welcomeImage = welcome.image ?? null;
  const { externalUrl: welcomeImageExternalUrl, storageId: welcomeImageStorageId } =
    getWelcomeImageSources(welcomeImage);
  const welcomeImageFromStorage = useStorageUrl(welcomeImageStorageId);
  const resolvedWelcomeImageUrl = welcomeImageExternalUrl ?? welcomeImageFromStorage ?? null;
  const questions = useMemo(() => payload?.Q ?? [], [payload]);

  const quizMeta = useQuery(api.quizzes.queries.getQuizMeta, { quizId });
  const previewUsageStatus = useQuery(api.billing.usage.domains.queries.getPreviewUsageStatus);

  // Store selectors
  const phase = useQuizPreviewStore(s => s.phase);
  const currentIndex = useQuizPreviewStore(s => s.currentIndex);
  const answers = useQuizPreviewStore(s => s.answers);
  const resultCode = useQuizPreviewStore(s => s.resultCode);
  const isGeneratingResult = useQuizPreviewStore(s => s.isGeneratingResult);
  const initialize = useQuizPreviewStore(s => s.initialize);
  const start = useQuizPreviewStore(s => s.start);
  const setAnswer = useQuizPreviewStore(s => s.setAnswer);
  const next = useQuizPreviewStore(s => s.next);
  const showComplete = useQuizPreviewStore(s => s.showComplete);
  const generateAndRecordResult = useQuizPreviewStore(s => s.generateAndRecordResult);
  const reset = useQuizPreviewStore(s => s.reset);
  const submissionData = useQuizPreviewStore(s => s.submissionData);
  const leadScore = useQuizPreviewStore(s => s.leadScore);
  const notes = useQuizPreviewStore(s => s.notes);
  const submissionDisplay = useMemo(() => {
    if (!submissionData || submissionData.length === 0) return null;
    try {
      const parsed: unknown = JSON.parse(submissionData);
      return JSON.stringify(parsed, null, 2);
    } catch (error) {
      console.error('Error parsing submission data:', error);
      return null;
    }
  }, [submissionData]);

  const draftId = useQuizDraftStore(s => s.draftId);

  // Convex actions/mutations
  const generateResultPreview = useAction(api.runtime.actions.generateQuizResultPreview);
  const storeSubmission = useMutation(api.runtime.mutations.previewStoreSubmission);

  // Async state
  const hasRecordedSubmission = useQuizPreviewStore(s => s.hasRecordedSubmission);

  // Local state for text input only
  const [inputValue, setInputValue] = useState('');

  // Initialize store when payload changes
  const initializedFor = useMemo(() => ({ current: null as string | null }), []);

  useEffect(() => {
    if (payload && initializedFor.current !== quizId) {
      initialize(payload);
      initializedFor.current = quizId;
    }
  }, [payload, quizId, initialize, initializedFor]);

  // Generate quiz result and record submission when entering complete phase
  useEffect(() => {
    if (phase === 'complete' && !resultCode && !isGeneratingResult && quizId && draftId) {
      generateAndRecordResult({
        quizId,
        draftId,
        generateResultPreview,
        storeSubmission,
      }).catch(_error => {
        toast.error('Failed to generate result. Please try again.');
      });
    }
  }, [
    phase,
    resultCode,
    isGeneratingResult,
    quizId,
    draftId,
    generateAndRecordResult,
    generateResultPreview,
    storeSubmission,
  ]);

  useEffect(() => {
    const q = questions[currentIndex];
    if (!q) return;
    const existing = answers[currentIndex];
    if (existing === null || existing === undefined) {
      setInputValue('');
      return;
    }
    if (q.type === 'likert' || q.type === 'number') {
      setInputValue(String(existing));
      return;
    }
    if (q.type === 'text') {
      setInputValue(String(existing));
      return;
    }
    if (q.type === 'single') {
      if (
        typeof existing === 'object' &&
        !Array.isArray(existing) &&
        'source' in existing &&
        existing.source === 'custom'
      ) {
        setInputValue(existing.text);
        return;
      }
      setInputValue('');
      return;
    }
    setInputValue('');
  }, [questions, currentIndex, answers]);

  const question = questions[currentIndex] ?? null;
  const allowSkip = question ? isQuestionSkippable(question) : false;

  const model = useMemo(() => {
    if (!question) return null;
    return buildQuestionRenderModel({
      question,
      answer: answers[currentIndex],
      allowSkip,
      disabled: phase === 'complete',
    });
  }, [question, answers, currentIndex, allowSkip, phase]);

  // Compute history inline instead of storing it
  const history = useMemo(() => {
    const items: Array<QuizMessage> = [];
    for (let i = 0; i < currentIndex; i += 1) {
      const answeredQuestion = questions[i];
      if (!answeredQuestion) continue;
      items.push(buildQuestionHistoryEntry(answeredQuestion));
      const answerValue = answers[i];
      const recordedAnswer = answerValue !== undefined ? answerValue : null;
      items.push({
        id: `user-${answeredQuestion.id}`,
        role: 'user',
        content: formatAnswerForHistory(answeredQuestion, recordedAnswer),
      });
    }
    return items;
  }, [answers, currentIndex, questions]);

  const advance = useCallback(
    (_q: QuestionRelease, nextAnswer: Answer | null) => {
      setAnswer(currentIndex, nextAnswer);
      next();
      setInputValue('');
    },
    [setAnswer, next, currentIndex]
  );

  const onPick = useCallback(
    (opt: ChatOption) => {
      const q = question;
      if (!q || q.type !== 'single') return;
      const answer: Answer = { source: 'option', optionId: opt.id };
      advance(q, answer);
    },
    [advance, question]
  );

  const onToggle = useCallback(
    (opt: ChatOption) => {
      const q = question;
      if (!q || q.type !== 'multi') return;
      const current = Array.isArray(answers[currentIndex])
        ? ([...answers[currentIndex]] as MultiAnswer)
        : [];
      const idx = current.findIndex(
        entry => entry.source === 'option' && entry.optionId === opt.id
      );
      if (idx >= 0) {
        current.splice(idx, 1);
      } else {
        current.push({ source: 'option', optionId: opt.id });
      }
      setAnswer(currentIndex, current.length === 0 ? null : current);
    },
    [currentIndex, question, answers, setAnswer]
  );

  const onSubmit = useCallback(
    (directValue?: string) => {
      const q = question;
      if (!q) return;

      if (q.type === 'single') {
        const trimmed = inputValue.trim();
        if (!q.allowCustomInput || trimmed.length === 0) return;
        const validation = validateAnswerForQuestion(q, {
          source: 'custom',
          text: trimmed,
        });
        if (!validation.valid) return;
        advance(q, validation.normalized);
        return;
      }

      if (q.type === 'multi') {
        const selectedRaw = answers[currentIndex];
        const selected = selectedRaw === undefined ? null : selectedRaw;
        const base: Answer | null = Array.isArray(selected)
          ? (selected.slice() as MultiAnswer)
          : null;
        const augmented = (() => {
          if (!q.allowCustomInput) return base;
          const trimmed = inputValue.trim();
          if (trimmed.length === 0) return base;
          const arr = Array.isArray(base) ? base.slice() : [];
          arr.push({ source: 'custom', text: trimmed });
          return arr as Answer;
        })();

        if (q.allowCustomInput && inputValue.trim().length > 0) {
          const withCustom = validateAnswerForQuestion(q, augmented);
          if (!withCustom.valid) return;
          advance(q, withCustom.normalized);
          return;
        }

        const normalized = validateAnswerForQuestion(q, selected);
        if (!normalized.valid) return;
        advance(q, normalized.normalized);
        return;
      }

      if (q.type === 'likert' || q.type === 'number') {
        // Use directValue if provided (from click/keyboard), otherwise use inputValue (from typing)
        const valueToUse =
          directValue !== undefined && typeof directValue === 'string' ? directValue : inputValue;
        const trimmed = valueToUse?.trim();
        if (trimmed.length === 0) {
          if (allowSkip) advance(q, null);
          return;
        }
        const parsed = NumberInputSchema.safeParse(trimmed);
        if (!parsed.success) return;
        const numeric = Number(parsed.data);
        if (!Number.isFinite(numeric)) return;
        const normalized = validateAnswerForQuestion(q, numeric);
        if (!normalized.valid) return;
        advance(q, normalized.normalized);
        return;
      }

      if (q.type === 'text') {
        const trimmed = inputValue.trim();
        if (trimmed.length === 0) {
          if (allowSkip) advance(q, null);
          return;
        }
        const normalized = validateAnswerForQuestion(q, trimmed);
        if (!normalized.valid) return;
        advance(q, normalized.normalized);
      }
    },
    [question, inputValue, answers, currentIndex, advance, allowSkip]
  );

  const onSkip = useCallback(() => {
    const q = question;
    if (!q) return;
    if (!allowSkip) return;
    advance(q, null);
  }, [question, allowSkip, advance]);

  const handleShowComplete = useCallback(() => {
    showComplete();
  }, [showComplete]);

  const rendererMessages = useMemo(() => {
    const isWelcome = phase === 'welcome';
    if (isWelcome) return [];
    const currentQ = question;
    return [...history, ...(currentQ ? [buildQuestionHistoryEntry(currentQ)] : [])];
  }, [phase, history, question]);

  // Calculate completion state
  const allQuestionsAnswered = answers.every(answer => answer !== undefined);
  const hasCompletedAllQuestions = currentIndex >= questions.length;
  const showCompletionCta =
    phase === 'inProgress' && hasCompletedAllQuestions && allQuestionsAnswered && payload;

  if (!payload) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-100">
        <span className="text-sm text-slate-500">Loading preview…</span>
      </div>
    );
  }

  // Show validation errors if draft is invalid
  if (validationErrors && validationErrors.length > 0) {
    return (
      <div className="flex h-screen min-h-screen flex-col bg-slate-100/80">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-6 py-4 shadow-sm backdrop-blur">
          <div className="flex flex-wrap items-center gap-3">
            <Link to={`/quiz/${quizId}/edit`} aria-label="Back to editor">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to editor
              </Button>
            </Link>
            <div className="hidden h-4 w-px bg-slate-200 sm:block" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-800">
                {quizMeta?.title ?? 'Untitled Quiz'}
              </p>
              <p className="text-xs text-slate-500">Can't preview yet</p>
            </div>
          </div>
          <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-700">
            <AlertTriangle className="mr-1 h-3 w-3" />
            Invalid
          </Badge>
        </header>
        <main className="flex h-full min-h-0 flex-1 items-center justify-center p-6">
          <div className="w-full max-w-2xl space-y-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-lg">
            <div className="space-y-2 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
                <AlertTriangle className="h-6 w-6 text-amber-600" />
              </div>
              <h1 className="text-xl font-semibold text-slate-900">
                This quiz can't be previewed yet
              </h1>
              <p className="text-sm text-slate-600">
                Fix these issues in the editor to see a preview of your quiz:
              </p>
            </div>
            <div className="max-h-[400px] space-y-2 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-4">
              {validationErrors.map(error => (
                <div
                  key={error}
                  className="flex items-start gap-2 rounded-md bg-white p-3 text-sm shadow-sm"
                >
                  <span className="text-destructive mt-0.5">•</span>
                  <span className="flex-1 text-slate-700">{formatValidationError(error)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-center">
              <Link to={`/quiz/${quizId}/edit`}>
                <Button>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Editor
                </Button>
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const composer =
    phase === 'inProgress' && model && !showCompletionCta
      ? {
          model,
          inputValue,
          onInputChange: setInputValue,
          onPick,
          onToggle,
          onSubmit,
          onSkip,
        }
      : undefined;

  return (
    <div className="flex h-screen min-h-screen flex-col bg-slate-100/80">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-6 py-4 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center gap-3">
          <Link to={`/quiz/${quizId}/edit`} aria-label="Back to editor">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to editor
            </Button>
          </Link>
          <div className="hidden h-4 w-px bg-slate-200 sm:block" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-800">
              {quizMeta?.title ?? 'Untitled Quiz'}
            </p>
            <p className="text-xs text-slate-500">Editor preview — tweaks here don’t persist.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">Preview</Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setInputValue('');
              reset();
            }}
          >
            <RefreshCcw className="mr-2 h-4 w-4" />
            Reset
          </Button>
        </div>
      </header>
      <main className="relative h-full min-h-0 flex-1">
        <div className="h-full w-full relative">
          {welcome.enabled && phase === 'welcome' ? (
            <WelcomeScreen
              config={welcome}
              theme={theme}
              businessLogoUrl={businessLogoImageUrl ?? undefined}
              businessLogoPlacement={businessLogo?.placement}
              imageUrl={resolvedWelcomeImageUrl ?? undefined}
              onStart={start}
              displayAeryLogo={displayAeryLogo}
            />
          ) : phase === 'complete' ? (
            <ResultsScreen
              theme={theme}
              businessLogoUrl={businessLogoImageUrl ?? undefined}
              businessLogoPlacement={businessLogo?.placement}
              displayAeryLogo={displayAeryLogo}
              code={resultCode ?? undefined}
              isLoading={isGeneratingResult}
            />
          ) : question || showCompletionCta ? (
            <Quiz theme={theme} className="h-full w-full">
              {showProgress && (
                <div className="sticky top-0 z-20 sm:hidden">
                  <QuizProgress current={currentIndex + 1} total={questions.length} />
                </div>
              )}

              {businessLogoImageUrl && (
                <QuizHeader className="px-2 py-4 sm:px-8 sm:py-8 xl:px-32">
                  <BusinessLogoHeader
                    logoUrl={businessLogoImageUrl}
                    placement={businessLogo?.placement}
                  />
                </QuizHeader>
              )}

              <QuizContent>
                {showProgress && (
                  <div className="hidden sm:block">
                    <QuizProgress current={currentIndex + 1} total={questions.length} />
                  </div>
                )}

                <QuizMessages>
                  {rendererMessages.map(msg =>
                    msg.role === 'assistant' ? (
                      <AssistantMessage
                        key={msg.id}
                        message={msg.content}
                        assistantLogoSrc={assistantLogoImageUrl ?? undefined}
                        assistantLogoConfig={assistantLogo}
                      />
                    ) : (
                      <UserMessage key={msg.id} message={msg.content} />
                    )
                  )}
                </QuizMessages>

                {composer && <QuestionComposer {...composer} />}

                {showCompletionCta && previewUsageStatus && (
                  <div className="space-y-3 px-1 py-2 sm:px-2">
                    <Alert>
                      <Info className="h-4 w-4" />
                      <AlertDescription>{previewUsageStatus.message}</AlertDescription>
                    </Alert>
                    {previewUsageStatus.canGenerate && (
                      <Button onClick={handleShowComplete} className="w-full" size="lg">
                        See results
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    )}
                  </div>
                )}
              </QuizContent>

              {displayAeryLogo && (
                <QuizFooter className="hidden sm:block">
                  <QuizAeryBadge />
                </QuizFooter>
              )}
            </Quiz>
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <div className="max-w-2xl rounded-3xl border border-dashed border-slate-300 bg-white/80 p-12 text-center shadow-inner">
                <p className="text-lg font-semibold text-slate-800">Add a question to preview</p>
                <p className="mt-2 text-sm text-slate-500">
                  Theme tweaks still render here so you can fine tune the look and feel.
                </p>
              </div>
            </div>
          )}
        </div>
        {phase === 'complete' && hasRecordedSubmission && submissionData ? (
          <Dialog>
            <DialogTrigger>
              <Item
                className="absolute block bottom-4 right-8 cursor-pointer hover:bg-primary/10"
                variant={'outline'}
              >
                <ItemContent>
                  <ItemTitle className="text-xs text-muted-foreground">Preview Only</ItemTitle>
                  <ItemDescription>See sample submission</ItemDescription>
                </ItemContent>
              </Item>
            </DialogTrigger>
            <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Submission Preview</DialogTitle>
              </DialogHeader>
              <div className="mt-4 space-y-6">
                {/* Lead Score Section */}
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-foreground">Lead Score</h3>
                  <div className="rounded-md border border-border bg-muted/50 px-4 py-2">
                    <span className="text-lg font-medium">{leadScore ?? 'N/A'}</span>
                  </div>
                </div>

                {/* Notes Section */}
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-foreground">Notes</h3>
                  <div className="rounded-md border border-border bg-muted/50 px-4 py-2">
                    <p className="text-sm text-foreground/80">{notes || 'No notes'}</p>
                  </div>
                </div>

                {/* Submission Data */}
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-foreground">Submission Data</h3>
                  <div className="prose w-full max-w-none">
                    <ReactMarkdown>{`\`\`\`json\n${submissionDisplay}\n\`\`\``}</ReactMarkdown>
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        ) : null}
      </main>
    </div>
  );
}
