import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { useCanvasStore } from '@/hooks/use-canvas-store';
import { Button } from '@aery/ui/components/button';
import { Input } from '@aery/ui/components/input';
import { Textarea } from '@aery/ui/components/textarea';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect } from 'react';

export default function LogicPreviewPanel() {
  const quizType = useQuizDraftStore(s => s.draft?.L?.quizType);
  switch (quizType) {
    case 'product-plan-matcher':
      return <PlanMatcherPreview />;
    case 'assessment-benchmark':
      return <AssessmentPreview />;
    case 'eligibility':
      return <EligibilityPreview />;
    default:
      return <EmptyLogicPreview quizType={quizType ?? 'unknown'} />;
  }
}

function EmptyLogicPreview({ quizType }: { quizType: string }) {
  return (
    <section
      aria-label="Logic preview"
      className="w-full max-w-md text-center text-gray-500"
    >
      <p data-testid="logic-preview-empty">
        Nothing to preview yet. (Quiz type: {quizType})
      </p>
    </section>
  );
}

function PlanMatcherPreview() {
  const draft = useQuizDraftStore(s => s.draft);
  const L = draft?.L;
  const products =
    L?.quizType === 'product-plan-matcher' ? (L.products ?? []) : [];
  const aiRouter =
    L?.quizType === 'product-plan-matcher'
      ? (L.aiRouter ?? { mode: 'default' })
      : { mode: 'default' };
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
      {aiRouter.mode === 'custom' && 'prompt' in aiRouter && (
        <p className="text-xs text-gray-500">
          Custom prompt: {aiRouter.prompt}
        </p>
      )}
    </section>
  );
}

function EligibilityPreview() {
  const draft = useQuizDraftStore(s => s.draft);
  const focus = useCanvasStore(s => s.logicFocus);
  const setFocusResults = useCanvasStore(s => s.focusLogicResults);
  const outcomes =
    draft?.L?.quizType === 'eligibility' ? (draft.L.outcomes ?? []) : [];
  const setOutcomes = useQuizDraftStore(s => s.setEligibilityOutcomes);
  const aiRouter =
    draft?.L?.quizType === 'eligibility'
      ? (draft.L.aiRouter ?? { mode: 'default' })
      : { mode: 'default' };
  const setAIRouter = useQuizDraftStore(s => s.setEligibilityAIRouter);
  const setOptionOutcome = useQuizDraftStore(s => s.setOptionOutcome);

  // Ensure results are the only focusable/highlighted entity in logic mode
  useEffect(() => {
    if (focus?.kind !== 'results') setFocusResults();
  }, [focus?.kind, setFocusResults]);

  const handleAddOutcome = () => {
    const id = `outcome-${Date.now()}`;
    setOutcomes([...(outcomes ?? []), { id, name: 'New Result' }]);
  };

  const handleRenameOutcome = (id: string, name: string) => {
    const next = (outcomes ?? []).map(o => (o.id === id ? { ...o, name } : o));
    setOutcomes(next);
  };

  const handleRemoveOutcome = (id: string) => {
    // Clear references across all questions first
    const questions = draft?.Q ?? [];
    questions.forEach(q => {
      if (q.type === 'single' || q.type === 'multi') {
        (q.options ?? []).forEach((opt, idx) => {
          if (opt.outcomeId === id) setOptionOutcome(q.id, idx, undefined);
        });
      }
    });
    // Then remove the outcome itself
    const next = (outcomes ?? []).filter(o => o.id !== id);
    setOutcomes(next);
  };

  return (
    <section
      aria-label="Logic preview"
      className="w-full max-w-md space-y-6 text-left"
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="text-sm font-medium">Results</div>
          <Button
            size="icon"
            variant="ghost"
            className="h-6 w-6"
            onClick={handleAddOutcome}
            aria-label="Add result"
            title="Add result"
          >
            <Plus className="h-3 w-3" />
          </Button>
        </div>
        <div className="space-y-2">
          {(outcomes ?? []).map(o => (
            <div
              key={o.id}
              className="flex items-center gap-2 rounded border p-2"
            >
              <Input
                value={o.name}
                onChange={e => handleRenameOutcome(o.id, e.target.value)}
                placeholder="Result name"
              />
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => handleRemoveOutcome(o.id)}
                aria-label="Delete result"
                title="Delete result"
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-sm font-medium">Decision Making</div>
        <div className="text-xs text-gray-600">
          Briefly: choose how AI routes answers to a result.
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={aiRouter.mode === 'default' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setAIRouter({ mode: 'default' })}
          >
            Default
          </Button>
          <span className="text-xs text-gray-500">
            Let Aery's AI intelligently select the best result.
          </span>
        </div>
        <div className="flex items-start gap-2">
          <Button
            variant={aiRouter.mode === 'custom' ? 'default' : 'outline'}
            size="sm"
            onClick={() =>
              setAIRouter({
                mode: 'custom',
                prompt:
                  aiRouter.mode === 'custom' && 'prompt' in aiRouter
                    ? aiRouter.prompt
                    : '',
              })
            }
          >
            Custom
          </Button>
          <div className="flex-1 text-xs text-gray-500">
            Specify rules on how to route to a result. When selected, provide a
            prompt below.
          </div>
        </div>

        {aiRouter.mode === 'custom' && (
          <div className="space-y-2 rounded border p-3">
            <Textarea
              placeholder="Describe how AI should route answers to outcomes. You can reference questions and outcomes by numbers, names, or plain English."
              value={
                aiRouter.mode === 'custom' && 'prompt' in aiRouter
                  ? aiRouter.prompt
                  : ''
              }
              onChange={e =>
                setAIRouter({ mode: 'custom', prompt: e.target.value })
              }
            />
            <div className="text-xs text-gray-600">
              The AI will be passed this prompt, the list of questions, the list
              of answers to your questions, and the available outcomes. You can
              refer to questions and outcomes by numbers, their name or text, or
              in plain English.
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function AssessmentPreview() {
  const draft = useQuizDraftStore(s => s.draft);
  const L = draft?.L;
  const isAssessment = L?.quizType === 'assessment-benchmark';
  const benchmarks = isAssessment ? (L.benchmarks ?? []) : [];
  const synthesisPrompt = isAssessment ? (L.synthesisPrompt ?? '') : '';
  if (!isAssessment)
    return <EmptyLogicPreview quizType={draft?.L?.quizType ?? 'unknown'} />;
  const outputTemplate = L.outputTemplate;

  const hasMin = (benchmarks?.length ?? 0) >= 3;
  if (!hasMin) {
    return (
      <section
        aria-label="Logic preview"
        className="w-full max-w-md text-center text-gray-500"
      >
        <p>Add at least 3 benchmarks to preview</p>
      </section>
    );
  }

  // Simple mock of output
  const overall = 82;
  return (
    <section
      aria-label="Logic preview"
      className="w-full max-w-md space-y-4 text-left"
    >
      <div className="space-y-3">
        {benchmarks.map(b => (
          <div key={b.id} className="rounded border p-3">
            <div className="font-medium">{b.name || 'Untitled'}</div>
            {b.description ? (
              <p className="text-sm text-gray-600">{b.description}</p>
            ) : null}
            <p className="text-xs text-gray-500">
              {b.associatedQuestions?.length ?? 0} linked question(s) • Range{' '}
              {b.scoringRange?.min ?? 0}-{b.scoringRange?.max ?? 10} • Rubric{' '}
              {b.rubric?.mode}
            </p>
          </div>
        ))}
      </div>
      {synthesisPrompt ? (
        <p className="truncate text-xs text-gray-500">
          Synthesis: {synthesisPrompt}
        </p>
      ) : null}
      <div className="rounded border p-3">
        <div className="mb-2 text-sm font-medium">
          Sample Output ({outputTemplate})
        </div>
        <div className="text-sm">
          Overall Score: {overall} / 100
          <div className="mt-1 text-xs text-gray-600">
            This is a mock preview. Final output is generated at runtime.
          </div>
        </div>
      </div>
    </section>
  );
}
