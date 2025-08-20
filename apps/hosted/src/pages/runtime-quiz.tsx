import * as React from "react";
import { useParams } from "react-router";
import { useQuery } from "convex/react";
import { api } from "@aery/backend/_generated/api";
import type { QuizReleasePayload, Question } from "@aery/types";
import { validateAnswerForQuestion, isQuestionSkippable } from "@aery/types";
import {
  useQuizRuntimeStore,
  getCurrentQuestion,
} from "@/state/use-quiz-runtime";
import QuestionBody from "@/components/runtime/questions/question-body";

export default function RuntimeQuiz() {
  const { slug } = useParams();
  const data = useQuery(
    api.quizzes.queries.getRuntimeReleaseBySlug,
    slug ? { slug } : "skip"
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

  // Initialize when the active release changes (stable by releaseId).
  const releaseId = data?.releaseId;
  React.useEffect(() => {
    if (payload) initialize(payload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [releaseId, initialize]);

  if (data === undefined) {
    return (
      <div className="p-6 max-w-2xl mx-auto space-y-2">
        <div className="h-6 w-40 bg-gray-200 animate-pulse rounded" />
        <div className="h-4 w-full bg-gray-100 animate-pulse rounded" />
        <div className="h-4 w-5/6 bg-gray-100 animate-pulse rounded" />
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
  if (phase === "inProgress" && payload) {
    const q: Question | null = getCurrentQuestion(payload, currentIndex);
    if (!q) return null;
    const currentAnswer = answers[currentIndex] ?? null;
    return (
      <div className="p-6 max-w-2xl mx-auto">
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
          <p className="text-sm text-gray-600 mt-1">{q.hintText}</p>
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
            disabled={(() => {
              if (currentAnswer === null) {
                return !isQuestionSkippable(q);
              }
              const res = validateAnswerForQuestion(q, currentAnswer);
              return !res.valid;
            })()}
          >
            Next
          </button>
        </div>

        <div className="mt-6">
          <div className="text-sm text-gray-500">Debug answer</div>
          <pre className="text-xs bg-gray-50 rounded p-2 overflow-auto">
            {JSON.stringify(currentAnswer)}
          </pre>
        </div>
      </div>
    );
  }

  if (phase === "leadGate") {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold">Lead capture</h1>
        <p className="text-gray-700 mt-2">
          Placeholder lead gate (non-functional). You can skip for now.
        </p>
        <div className="mt-6 flex gap-2">
          <button
            className="inline-flex items-center rounded bg-gray-100 px-4 py-2 text-gray-900 hover:bg-gray-200"
            onClick={back}
          >
            Back
          </button>
          <button
            className="inline-flex items-center rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            onClick={skipLeadGate}
          >
            Continue
          </button>
        </div>
      </div>
    );
  }

  if (phase === "result") {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold">Your result</h1>
        <p className="text-gray-700 mt-2">Sample, dummy result page.</p>
        <div className="mt-4">
          <div className="text-sm text-gray-500">Debug answers</div>
          <pre className="text-xs bg-gray-50 rounded p-2 overflow-auto">
            {JSON.stringify(answers)}
          </pre>
        </div>
        <div className="mt-6">
          <button
            className="inline-flex items-center rounded bg-gray-100 px-4 py-2 text-gray-900 hover:bg-gray-200"
            onClick={back}
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  const welcome = payload?.C?.welcome;
  return (
    <div className="p-6 max-w-2xl mx-auto">
      {welcome ? (
        <>
          <h1 className="text-2xl font-bold mb-2">{welcome.title}</h1>
          <p className="text-gray-700 whitespace-pre-wrap">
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
