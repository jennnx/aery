import * as React from "react";
import { useParams } from "react-router";
import { useQuery } from "convex/react";
import { api } from "@aery/backend/_generated/api";
import type { QuizReleasePayload } from "@aery/types";

export default function RuntimeQuiz() {
  const { slug } = useParams();
  const data = useQuery(
    api.quizzes.queries.getRuntimeReleaseBySlug,
    slug ? { slug } : "skip",
  );

  // Derive payload type-safely; safe when data is undefined/null
  const payload = (data && data.payload) as QuizReleasePayload | undefined;

  // Runtime state + start handler
  const [runtime, setRuntime] = React.useState<{
    releasePayload: QuizReleasePayload;
    currentIndex: number;
    answers: Array<unknown>;
  } | null>(null);
  const onStart = React.useCallback(() => {
    if (!payload) return;
    setRuntime({ releasePayload: payload, currentIndex: 0, answers: [] });
  }, [payload]);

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

  // Simple runtime placeholder once started
  if (runtime) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold">Quiz</h1>
        <p className="mt-2 text-gray-700">Runtime started.</p>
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
            onClick={onStart}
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
