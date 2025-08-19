import { Link } from "react-router";
import { useQuery } from "convex/react";
import { api } from "@aery/backend/_generated/api";

export function QuizList() {
  const quizzes = useQuery(api.quizzes.queries.listForActiveProfile, {});

  if (!quizzes) {
    return <div className="text-sm text-muted-foreground">Loading…</div>;
  }

  if (quizzes.length === 0) {
    return <div className="text-sm text-muted-foreground">No quizzes yet.</div>;
  }

  return (
    <ul className="space-y-2">
      {quizzes.map((q) => (
        <li key={q._id}>
          <Link
            className="text-blue-600 hover:underline"
            to={`/quiz/${q._id}/edit`}
          >
            {q.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}
