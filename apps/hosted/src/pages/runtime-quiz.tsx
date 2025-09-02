import * as React from 'react';
import { useParams } from 'react-router';
import { useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import type { QuizReleasePayload, Question } from '@aery/types';
import { validateAnswerForQuestion, isQuestionSkippable } from '@aery/types';
import {
  useQuizRuntimeStore,
  getCurrentQuestion,
} from '@/state/use-quiz-runtime';
import QuestionBody from '@/components/runtime/questions/question-body';
import ResultStage from '@/components/runtime/result-stage';

export default function RuntimeQuiz() {
  const [leadName, setLeadName] = React.useState('');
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
  const skipLeadGate = useQuizRuntimeStore(s => s.skipLeadGate);
  const completeLeadGate = useQuizRuntimeStore(s => s.completeLeadGate);

  // Initialize when the active release changes (stable by releaseId).
  const releaseId = data?.releaseId;
  React.useEffect(() => {
    if (payload) initialize(payload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [releaseId, initialize]);

  if (data === undefined) {
    return (
      <div className="mx-auto max-w-2xl space-y-2 p-6">
        <div className="h-6 w-40 animate-pulse rounded bg-gray-200" />
        <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
        <div className="h-4 w-5/6 animate-pulse rounded bg-gray-100" />
      </div>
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

  // Phases
  if (phase === 'inProgress' && payload) {
    const q: Question | null = getCurrentQuestion(payload, currentIndex);
    if (!q) return null;
    const currentAnswer = answers[currentIndex] ?? null;
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <button
            className="text-blue-600 hover:underline disabled:text-gray-400"
            onClick={back}
            disabled={currentIndex === 0 && payload.C?.welcome !== undefined}
          >
            Back
          </button>
          <div className="text-sm text-gray-500">Question</div>
        </div>

        <h2 className="text-xl font-semibold">{q.prompt}</h2>
        {q.hintText ? (
          <p className="mt-1 text-sm text-gray-600">{q.hintText}</p>
        ) : null}

        <div className="mt-4">
          <QuestionBody
            question={q}
            value={currentAnswer}
            onChange={val => setAnswer(currentIndex, val)}
          />
        </div>

        <div className="mt-6 flex gap-2">
          <button
            className="inline-flex items-center rounded bg-gray-100 px-4 py-2 text-gray-900 hover:bg-gray-200"
            onClick={() => setAnswer(currentIndex, null)}
          >
            Clear
          </button>
          <button
            className="inline-flex items-center rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            onClick={next}
            disabled={
              currentAnswer === null
                ? !isQuestionSkippable(q)
                : !validateAnswerForQuestion(q, currentAnswer).valid
            }
          >
            Next
          </button>
        </div>

        <div className="mt-6">
          <div className="text-sm text-gray-500">Debug answer</div>
          <pre className="overflow-auto rounded bg-gray-50 p-2 text-xs">
            {JSON.stringify(currentAnswer)}
          </pre>
        </div>
      </div>
    );
  }

  if (phase === 'leadGate') {
    const required = Boolean(payload?.C?.leadGate?.required);
    return (
      <div className="mx-auto max-w-2xl p-6">
        <h1 className="text-2xl font-bold">Lead capture</h1>
        <p className="mt-2 text-gray-700">Please enter your name.</p>
        <div className="mt-4">
          <label
            htmlFor="lead-name"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            Name{required ? <span className="ml-1 text-red-500">*</span> : null}
          </label>
          <input
            type="text"
            id="lead-name"
            name="name"
            autoComplete="name"
            autoFocus
            aria-required={required}
            className="w-full rounded border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            placeholder="Your name"
            value={leadName}
            onChange={e => setLeadName(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && (!required || leadName.trim() !== '')) {
                e.preventDefault();
                completeLeadGate();
              }
            }}
          />
        </div>
        <div className="mt-6 flex gap-2">
          <button
            className="inline-flex items-center rounded bg-gray-100 px-4 py-2 text-gray-900 hover:bg-gray-200"
            onClick={back}
          >
            Back
          </button>
          {!required ? (
            <button
              className="inline-flex items-center rounded bg-gray-100 px-4 py-2 text-gray-900 hover:bg-gray-200"
              onClick={skipLeadGate}
            >
              Skip
            </button>
          ) : null}
          <button
            className="inline-flex items-center rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={completeLeadGate}
            disabled={required && leadName.trim() === ''}
          >
            Continue
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'result') {
    if (!payload) return null;
    return <ResultStage payload={payload} answers={answers} onBack={back} />;
  }

  const welcome = payload?.C?.welcome;
  return (
    <div className="mx-auto max-w-2xl p-6">
      {welcome ? (
        <>
          <h1 className="mb-2 text-2xl font-bold">{welcome.title}</h1>
          <p className="whitespace-pre-wrap text-gray-700">
            {welcome.bodyMarkdown}
          </p>
          <button
            className="mt-4 inline-flex items-center rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            onClick={start}
          >
            Start
          </button>
        </>
      ) : (
        <h1 className="text-2xl font-bold">Welcome</h1>
      )}
    </div>
  );
}
