import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';

export default function LogicPreviewPanel() {
  const quizType = useQuizDraftStore(s => s.draft?.L?.quizType);
  return (
    <section
      aria-label="Logic preview"
      className="w-full max-w-md text-center text-gray-500"
    >
      <p data-testid="logic-preview-empty">
        Nothing to preview yet. (Quiz type: {quizType ?? 'unknown'})
      </p>
    </section>
  );
}
