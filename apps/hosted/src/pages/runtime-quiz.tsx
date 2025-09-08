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
  type Answer,
} from '@/state/use-quiz-runtime';
import ResultStage from '@/components/runtime/result-stage';
import { ChatContainer } from '@aery/ui/components/chat-container';
import { ChatMessage } from '@aery/ui/components/chat-message';
import { ChatOptions, type ChatOption } from '@aery/ui/components/chat-options';
import { ChatInput } from '@aery/ui/components/chat-input';
import { ChatSendButton } from '@aery/ui/components/chat-send-button';
import { Button } from '@aery/ui/components/button';
import { ChatThinking } from '@aery/ui/components/chat-thinking';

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
      const opt = question.options.find(o => o.id === answer);
      return opt ? opt.label : String(answer);
    }
    if (question.type === 'multi') {
      const selected = new Set(
        Array.isArray(answer) ? (answer as Array<string>) : []
      );
      const labels = question.options
        .filter(o => selected.has(o.id))
        .map(o => o.label);
      return labels.join(', ');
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

    // Single choice: render options; auto-advance on select
    if (q.type === 'single') {
      const options: Array<ChatOption> = (q?.options ?? []).map(o => ({
        id: o.id,
        label: o.label,
      }));
      const onPick = (opt: ChatOption) => {
        setAnswer(currentIndex, opt.id);
        next();
      };
      return (
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <ChatOptions options={options} onSelect={onPick} />
          </div>
          {isQuestionSkippable(q) ? (
            <Button variant="ghost" onClick={next} className="shrink-0">
              Skip
            </Button>
          ) : null}
        </div>
      );
    }

    // Multi choice: toggles with continue
    if (q.type === 'multi') {
      const selectedArr = (answers[currentIndex] as Array<string> | null) ?? [];
      const selectedSet = new Set(selectedArr);
      const options: Array<ChatOption> = (q?.options ?? []).map(o => ({
        id: o.id,
        label: o.label,
      }));
      const toggle = (opt: ChatOption) => {
        const nextSet = new Set(selectedSet);
        if (nextSet.has(opt.id)) nextSet.delete(opt.id);
        else nextSet.add(opt.id);
        const nextArr = Array.from(nextSet);
        setAnswer(
          currentIndex,
          nextArr.length === 0 ? null : (nextArr as unknown as Answer)
        );
      };
      const canContinue = (() => {
        const arr = (answers[currentIndex] as Array<string> | null) ?? [];
        if (arr.length === 0) return isQuestionSkippable(q);
        const result = validateAnswerForQuestion(q, arr);
        return result.valid;
      })();
      const onContinue = () => {
        next();
      };
      return (
        <div className="flex w-full items-end gap-3">
          <div className="flex-1">
            <ChatOptions options={options} onSelect={toggle} />
          </div>
          <ChatSendButton onClick={onContinue} disabled={!canContinue} />
        </div>
      );
    }

    // Likert: numbers as options; auto-advance on pick
    if (q.type === 'likert') {
      const min = q?.validation?.min ?? 1;
      const max = q?.validation?.max ?? 5;
      const options: Array<ChatOption> = Array.from(
        { length: max - min + 1 },
        (_, i) => {
          const n = min + i;
          return { id: String(n), label: String(n) };
        }
      );
      const onPick = (opt: ChatOption) => {
        setAnswer(currentIndex, Number(opt.id) as unknown as Answer);
        next();
      };
      return (
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <ChatOptions
              options={options}
              onSelect={onPick}
              orientation="grid"
            />
          </div>
          {isQuestionSkippable(q) ? (
            <Button variant="ghost" onClick={next} className="shrink-0">
              Skip
            </Button>
          ) : null}
        </div>
      );
    }

    // Text/Number: input + send; validate before enabling
    if (q.type === 'text' || q.type === 'number') {
      const computeValue = (): string | number | null => {
        if (q.type === 'text') return inputRaw.length === 0 ? null : inputRaw;
        if (inputRaw.trim() === '') return null;
        const parsed = NumberInputSchema.safeParse(inputRaw);
        if (parsed.success && isFinite(parsed.data as number))
          return parsed.data as number;
        return null;
      };
      const val = computeValue();
      const isValid = (() => {
        if (val === null) return isQuestionSkippable(q);
        const result = validateAnswerForQuestion(q, val as never);
        return result.valid;
      })();
      const onSubmit = () => {
        const value = computeValue();
        if (value === null) {
          if (isQuestionSkippable(q)) next();
          return;
        }
        setAnswer(currentIndex, value as unknown as Answer);
        next();
      };
      return (
        <div className="flex items-center gap-3">
          <ChatInput
            value={inputRaw}
            onChange={e => setInputRaw(e.target.value)}
            placeholder={q.placeholder ?? 'Type your answer'}
            onKeyDown={e => {
              const ne = e.nativeEvent as KeyboardEvent;
              if (ne && typeof ne.isComposing === 'boolean' && ne.isComposing)
                return;
              if (e.key === 'Enter') {
                e.preventDefault();
                onSubmit();
              }
            }}
          />
          <ChatSendButton onClick={onSubmit} disabled={!isValid} />
        </div>
      );
    }

    return null;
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
          <ChatMessage variant="assistant">
            <div className="font-medium">{q.prompt}</div>
            {q.hintText ? (
              <div className="text-muted-foreground mt-1 text-xs">
                {q.hintText}
              </div>
            ) : null}
          </ChatMessage>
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
