import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import type { PlanMatcherAIRouter, PlanMatcherProduct } from '@aery/types';

export default function LogicPreviewPanel() {
  const quizType = useQuizDraftStore(s => s.draft?.L?.quizType);
  const products = useQuizDraftStore(s =>
    s.draft?.L?.quizType === 'product-plan-matcher'
      ? (s.draft.L.products ?? [])
      : []
  ) as PlanMatcherProduct[];
  const aiRouter = useQuizDraftStore(s =>
    s.draft?.L?.quizType === 'product-plan-matcher'
      ? (s.draft.L.aiRouter ?? { mode: 'default' })
      : { mode: 'default' }
  ) as PlanMatcherAIRouter;

  if (quizType !== 'product-plan-matcher') {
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

  return (
    <section
      aria-label="Logic preview"
      className="w-full max-w-md space-y-4 text-left"
    >
      <div className="space-y-3">
        {products.map(p => (
          <div key={p.id} className="rounded border p-3">
            <div className="font-medium">{p.name}</div>
            <p className="text-sm text-gray-600">{p.description}</p>
          </div>
        ))}
      </div>
      {aiRouter.mode === 'custom' && (
        <p className="text-xs text-gray-500">
          Custom prompt: {aiRouter.prompt}
        </p>
      )}
    </section>
  );
}
