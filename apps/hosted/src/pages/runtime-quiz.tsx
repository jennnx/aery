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
import type { Answer } from '@aery/types';
import ResultStage from '@/components/runtime/result-stage';
import { ChatContainer } from '@aery/ui/components/chat-container';
import { ChatMessage } from '@aery/ui/components/chat-message';
import type { ChatOption } from '@aery/ui/components/chat-options';
import { Button } from '@aery/ui/components/button';
import { ChatThinking } from '@aery/ui/components/chat-thinking';
import { QuestionComposer } from '@aery/quiz-ui/components/question-composer';
import { buildQuestionRenderModel } from '@aery/quiz-ui/models/question-render-model';

export default function RuntimeQuiz() {
  const { slug } = useParams();
  const data = useQuery(
    api.quizzes.queries.getRuntimeReleaseBySlug,
    slug ? { slug } : { slug: undefined }
  );

  // Derive payload type-safely; safe when data is undefined/null
  const payload = (data && data.payload) as QuizReleasePayload | undefined;

  // Bind to runtime store
  const phase = useQuizRuntimeStore(s => s.phase);
  const currentIndex = useQuizRuntimeStore(s => s.currentIndex);
  const answers = useQuizRuntimeStore(s => s.answers);
  const initialize = useQuizRuntimeStore(s => s.initialize);
  const start = useQuizRuntimeStore(s => s.start);
  const setAnswer = useQuizRuntimeStore(s => s.setAnswer);
  const next = useQuizRuntimeStore(s => s.next);
  const back = useQuizRuntimeStore(s => s.back);

  // Local UI state for text/number input of the current question
  const [inputRaw, setInputRaw] = React.useState<string>('');

  const currentQuestion: Question | null = React.useMemo(() => {
    if (!payload || phase !== 'inProgress') return null;
    return getCurrentQuestion(payload, currentIndex);
  }, [payload, phase, currentIndex]);

  React.useEffect(() => {
    if (
      currentQuestion?.type === 'text' ||
      currentQuestion?.type === 'number'
    ) {
      const existing = answers[currentIndex];
      setInputRaw(
        existing === null || existing === undefined ? '' : String(existing)
      );
    } else {
      setInputRaw('');
    }
  }, [currentQuestion, answers, currentIndex]);

  // Initialize when the active release changes (stable by releaseId).
  const releaseId = data?.releaseId;
  React.useEffect(() => {
    if (payload) initialize(payload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [releaseId, initialize]);

  if (data === undefined) {
    return (
      <ChatContainer showBackground>
        <div className="flex-1 space-y-4">
          <ChatThinking />
          <ChatMessage variant="assistant">Loading quiz…</ChatMessage>
        </div>
      </ChatContainer>
    );
  }

  if (data === null) {
    return (
      <div className="p-6">
        <h1 className="text-xl font-semibold">Not published</h1>
        <p className="text-sm text-gray-600">This quiz is not available.</p>
      </div>
    );
  }

  // Helpers to render chat history and composer
  const formatAnswerForDisplay = (
    question: Question,
    answer: Answer
  ): string => {
    if (question.type === 'single') {
      if (typeof answer === 'object' && 'source' in answer) {
        if (answer.source === 'option') {
          const opt = question.options.find(o => o.id === answer.optionId);
          return opt ? opt.label : answer.optionId;
        }
        return answer.text;
      }
      return '';
    }
    if (question.type === 'multi') {
      if (Array.isArray(answer)) {
        const labels: Array<string> = [];
        for (const entry of answer) {
          if (entry.source === 'option') {
            const opt = question.options.find(o => o.id === entry.optionId);
            labels.push(opt ? opt.label : entry.optionId);
          } else if (entry.source === 'custom') {
            labels.push(entry.text);
          }
        }
        return labels.join(', ');
      }
      return '';
    }
    if (question.type === 'likert') {
      return String(answer);
    }
    if (question.type === 'text' || question.type === 'number') {
      return String(answer);
    }
    return String(answer);
  };

  const renderHistory = () => {
    if (!payload) return null;
    const nodes: Array<React.ReactNode> = [];
    const upto = phase === 'inProgress' ? currentIndex : payload.Q.length;
    for (let i = 0; i < upto; i += 1) {
      const q = payload.Q[i];
      if (!q) continue;
      nodes.push(
        <ChatMessage key={`q-${q.id}`} variant="assistant">
          <div className="font-medium">{q.prompt}</div>
          {q.hintText ? (
            <div className="text-muted-foreground mt-1 text-xs">
              {q.hintText}
            </div>
          ) : null}
        </ChatMessage>
      );
      const ans = answers[i];
      if (ans !== null && ans !== undefined) {
        nodes.push(
          <ChatMessage key={`a-${q.id}`} variant="user">
            {formatAnswerForDisplay(q, ans as Answer)}
          </ChatMessage>
        );
      }
    }
    return nodes;
  };

  const renderComposer = () => {
    if (!payload || phase !== 'inProgress') return null;
    const q = currentQuestion as Question;
    if (!q) return null;

    const allowSkip = isQuestionSkippable(q);
    const answerForIndex = answers[currentIndex];

    const model = buildQuestionRenderModel({
      question: q,
      answer: answerForIndex,
      allowSkip,
      disabled: false,
    });

    const onPick = (opt: ChatOption) => {
      if (q.type === 'likert') {
        setAnswer(currentIndex, Number(opt.id) as unknown as Answer);
      } else {
        setAnswer(currentIndex, {
          source: 'option',
          optionId: opt.id,
        } as unknown as Answer);
      }
      next();
    };

    const onToggle = (opt: ChatOption) => {
      const current = answers[currentIndex];
      const selectedArr = (Array.isArray(current) ? current : []) as Array<
        | { source: 'option'; optionId: string }
        | { source: 'custom'; text: string }
      >;
      const exists = selectedArr.some(
        e => e.source === 'option' && e.optionId === opt.id
      );
      const nextArr = exists
        ? selectedArr.filter(
            e => !(e.source === 'option' && e.optionId === opt.id)
          )
        : [...selectedArr, { source: 'option', optionId: opt.id }];
      setAnswer(
        currentIndex,
        nextArr.length === 0 ? null : (nextArr as unknown as Answer)
      );
    };

    const onInputChange = (value: string) => {
      setInputRaw(value);
    };

    const onSubmit = () => {
      if (q.type === 'text') {
        const value = inputRaw.length === 0 ? null : inputRaw;
        if (value === null) {
          if (allowSkip) next();
          return;
        }
        const result = validateAnswerForQuestion(q, value as never);
        if (!result.valid) return;
        setAnswer(currentIndex, value as unknown as Answer);
        next();
        return;
      }
      if (q.type === 'number') {
        if (inputRaw.trim() === '') {
          if (allowSkip) next();
          return;
        }
        const parsed = NumberInputSchema.safeParse(inputRaw);
        if (!(parsed.success && isFinite(parsed.data as number))) return;
        const value = parsed.data as number;
        const result = validateAnswerForQuestion(q, value as never);
        if (!result.valid) return;
        setAnswer(currentIndex, value as unknown as Answer);
        next();
      }
    };

    const onSkip = () => next();

    return (
      <QuestionComposer
        model={model}
        onPick={onPick}
        onToggle={onToggle}
        onInputChange={onInputChange}
        onSubmit={onSubmit}
        onSkip={onSkip}
      />
    );
  };

  // Phases
  if (phase === 'inProgress' && payload) {
    const q = getCurrentQuestion(payload, currentIndex) as Question;
    if (!q) return null;
    return (
      <ChatContainer showBackground>
        <div className="mb-3 flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={back}
            disabled={currentIndex === 0 && payload.C?.welcome !== undefined}
          >
            Back
          </Button>
          <div className="text-muted-foreground text-xs">
            Question {currentIndex + 1} of {payload.Q.length}
          </div>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto pr-1">
          {renderHistory()}
        </div>
        <div className="mt-4">{renderComposer()}</div>
      </ChatContainer>
    );
  }

  if (phase === 'result') {
    if (!payload) return null;
    return <ResultStage payload={payload} answers={answers} onBack={back} />;
  }

  const welcome = payload?.C?.welcome;
  return (
    <ChatContainer showBackground>
      <div className="flex-1 space-y-4 overflow-y-auto">
        <ChatMessage variant="assistant">
          {welcome ? (
            <div>
              <div className="text-lg font-semibold">{welcome.title}</div>
              <div className="text-muted-foreground mt-1 text-sm whitespace-pre-wrap">
                {welcome.bodyMarkdown}
              </div>
            </div>
          ) : (
            <div className="text-lg font-semibold">Welcome</div>
          )}
        </ChatMessage>
      </div>
      <div className="mt-4">
        <Button onClick={start}>Start</Button>
      </div>
    </ChatContainer>
  );
}
