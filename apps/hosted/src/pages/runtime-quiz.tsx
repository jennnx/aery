import * as React from 'react';
import { useParams } from 'react-router';
import { useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import type { QuizReleasePayload, Question } from '@aery/types';
import {
  validateAnswerForQuestion,
  isQuestionSkippable,
  NumberInputSchema,
} from '@aery/types';
import {
  useQuizRuntimeStore,
  getCurrentQuestion,
} from '@/state/use-quiz-runtime';
import type { Answer, MultiAnswer } from '@aery/types';
import { QuizSurface } from '@aery/quiz-ui/components/quiz-surface';
import { QuizThemeProvider } from '@aery/quiz-ui/components/quiz-theme-provider';
import { ChatMessage } from '@aery/ui/components/chat-message';
import type { ChatOption } from '@aery/ui/components/chat-options';
import { ChatThinking } from '@aery/ui/components/chat-thinking';
import { QuestionComposer } from '@aery/quiz-ui/components/question-composer';
import { buildQuestionRenderModel } from '@aery/quiz-ui/models/question-render-model';

// Helpers

function LoadingSurface() {
  return (
    <QuizSurface
      content={
        <div className="flex-1 space-y-4">
          <ChatThinking />
          <ChatMessage variant="assistant">Loading quiz…</ChatMessage>
        </div>
      }
    />
  );
}

function NotPublishedSurface() {
  return (
    <QuizSurface
      content={
        <div className="space-y-2 p-6">
          <h1 className="text-xl font-semibold">Not published</h1>
          <p className="text-muted-foreground text-sm">
            This quiz is not available.
          </p>
        </div>
      }
    />
  );
}

function Composer({
  question,
  allowSkip,
  answers,
  currentIndex,
  setAnswer,
  next,
  logoUrl,
}: {
  question: Question;
  allowSkip: boolean;
  answers: Array<Answer | null>;
  currentIndex: number;
  setAnswer: (index: number, answer: Answer | null) => void;
  next: () => void;
  logoUrl?: string;
}) {
  const [inputRaw, setInputRaw] = React.useState<string>('');

  React.useEffect(() => {
    if (
      question.type === 'text' ||
      question.type === 'number' ||
      question.type === 'likert'
    ) {
      const existing = answers[currentIndex];
      setInputRaw(
        existing === null || existing === undefined ? '' : String(existing)
      );
    } else {
      setInputRaw('');
    }
  }, [question, answers, currentIndex]);

  const model = React.useMemo(
    () =>
      buildQuestionRenderModel({
        question,
        answer: answers[currentIndex],
        allowSkip,
        disabled: false,
      }),
    [question, answers, currentIndex, allowSkip]
  );

  const onPick = (opt: ChatOption) => {
    if (question.type === 'single') {
      const ans = { source: 'option', optionId: opt.id } as const;
      setAnswer(currentIndex, ans);
      next();
    }
  };

  const onToggle = (opt: ChatOption) => {
    if (question.type !== 'multi') return;
    const current = answers[currentIndex];
    const selectedArr: MultiAnswer = Array.isArray(current) ? current : [];
    const exists = selectedArr.some(
      e => e.source === 'option' && e.optionId === opt.id
    );
    const nextArr: MultiAnswer = exists
      ? (selectedArr.filter(
          e => !(e.source === 'option' && e.optionId === opt.id)
        ) as MultiAnswer)
      : [...selectedArr, { source: 'option' as const, optionId: opt.id }];
    setAnswer(currentIndex, nextArr.length === 0 ? null : nextArr);
  };

  const onSubmit = () => {
    if (question.type === 'text') {
      const value = inputRaw.length === 0 ? null : inputRaw;
      if (value === null) {
        if (allowSkip) next();
        return;
      }
      const result = validateAnswerForQuestion(question, value);
      if (!result.valid) return;
      setAnswer(currentIndex, result.normalized);
      next();
      return;
    }
    if (question.type === 'number' || question.type === 'likert') {
      if (inputRaw.trim() === '') {
        if (allowSkip) next();
        return;
      }
      const parsed = NumberInputSchema.safeParse(inputRaw);
      if (!parsed.success) return;
      const value = parsed.data;
      if (!(typeof value === 'number' && isFinite(value))) return;
      const result = validateAnswerForQuestion(question, value);
      if (!result.valid) return;
      setAnswer(currentIndex, result.normalized);
      next();
    }
  };

  return (
    <QuestionComposer
      model={model}
      logoUrl={logoUrl}
      inputValue={inputRaw}
      onPick={onPick}
      onToggle={onToggle}
      onInputChange={setInputRaw}
      onSubmit={onSubmit}
      onSkip={next}
    />
  );
}

function InProgressSurface({
  payload,
  logoUrl,
  currentIndex,
  answers,
  setAnswer,
  next,
}: {
  payload: QuizReleasePayload;
  logoUrl?: string;
  currentIndex: number;
  answers: Array<Answer | null>;
  setAnswer: (index: number, answer: Answer | null) => void;
  next: () => void;
}) {
  const q = getCurrentQuestion(payload, currentIndex);
  if (!q) return null;
  const allowSkip = isQuestionSkippable(q);
  return (
    <QuizThemeProvider theme={payload.C.theme}>
      <QuizSurface
        className="px-4 py-8"
        content={
          <Composer
            question={q}
            allowSkip={allowSkip}
            answers={answers}
            currentIndex={currentIndex}
            setAnswer={setAnswer}
            next={next}
            logoUrl={logoUrl}
          />
        }
      />
    </QuizThemeProvider>
  );
}

export default function RuntimeQuiz() {
  const { slug } = useParams();
  const data = useQuery(
    api.quizzes.queries.getRuntimeReleaseBySlug,
    slug ? { slug } : { slug: undefined }
  );

  const payload = data?.payload;

  const phase = useQuizRuntimeStore(s => s.phase);
  const currentIndex = useQuizRuntimeStore(s => s.currentIndex);
  const answers = useQuizRuntimeStore(s => s.answers);
  const initialize = useQuizRuntimeStore(s => s.initialize);
  // const start = useQuizRuntimeStore(s => s.start);
  const setAnswer = useQuizRuntimeStore(s => s.setAnswer);
  const next = useQuizRuntimeStore(s => s.next);

  const releaseId = data?.releaseId;
  const initializedFor = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (releaseId && payload && initializedFor.current !== releaseId) {
      initialize(payload);
      initializedFor.current = releaseId;
    }
  }, [releaseId, payload, initialize]);

  if (data === undefined) return <LoadingSurface />;
  if (data === null) return <NotPublishedSurface />;

  if (phase === 'inProgress' && payload) {
    return (
      <div className="flex h-screen min-h-screen items-center justify-center">
        <div className="h-screen lg:h-[85dvh] xl:h-[75dvh]">
          <div className="h-full">
            <InProgressSurface
              payload={payload}
              logoUrl={data.logoUrl}
              currentIndex={currentIndex}
              answers={answers}
              setAnswer={setAnswer}
              next={next}
            />
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'result') {
    // TODO: Implement result surface
    return <div>unimplemented</div>;
  }

  // const welcome = payload?.C?.welcome;
  // TODO: Implement welcome surface
  return <div>unimplemented</div>;
}
