import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { useEditorStore } from '@/hooks/use-editor-store';
import { Button } from '@aery/ui/components/button';
import { Input } from '@aery/ui/components/input';
import { Textarea } from '@aery/ui/components/textarea';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import PlanMatcherCanvas from '@/components/editor/canvas/plan-matcher-canvas';
import DiagnosticCanvas from '@/components/editor/canvas/diagnostic-canvas';
import type {
  AssessmentBenchmarkBenchmark,
  AssessmentBenchmarkLogic,
  QuizDraftPayload,
} from '@aery/types';

export default function LogicCanvas() {
  const quizType = useQuizDraftStore(s => s.draft?.L?.quizType);
  switch (quizType) {
    case 'product-plan-matcher':
      return <PlanMatcherCanvas />;
    case 'assessment-benchmark':
      return <AssessmentCanvas />;
    case 'diagnostic':
      return <DiagnosticCanvas />;
    case 'eligibility':
      return <EligibilityPreview />;
    default:
      return <EmptyLogicCanvas quizType={quizType ?? 'unknown'} />;
  }
}

function EmptyLogicCanvas({ quizType }: { quizType: string }) {
  return (
    <section
      aria-label="Logic canvas"
      className="w-full max-w-md text-center text-gray-500"
    >
      <p data-testid="logic-canvas-empty">
        Nothing to preview yet. (Quiz type: {quizType})
      </p>
    </section>
  );
}

// migrated to dedicated file

function EligibilityPreview() {
  const draft = useQuizDraftStore(s => s.draft);
  const focus = useEditorStore(s => s.logicFocus);
  const setFocusResults = useEditorStore(s => s.focusLogicResults);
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
      aria-label="Logic canvas"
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

function AssessmentCanvas() {
  const draft = useQuizDraftStore(s => s.draft);
  const L = draft?.L;
  const isAssessment = L?.quizType === 'assessment-benchmark';
  const benchmarks = isAssessment ? (L.benchmarks ?? []) : [];
  const synthesisPrompt = isAssessment ? (L.synthesisPrompt ?? '') : '';
  const setSynthesisPrompt = useQuizDraftStore(s => s.setSynthesisPrompt);
  const setOutputTemplate = useQuizDraftStore(s => s.setOutputTemplate);
  const addBenchmark = useQuizDraftStore(s => s.addBenchmark);
  const updateBenchmark = useQuizDraftStore(s => s.updateBenchmark);
  const removeBenchmark = useQuizDraftStore(s => s.removeBenchmark);
  // const assignQuestionToBenchmark = useQuizDraftStore(
  //   s => s.assignQuestionToBenchmark
  // );
  if (!isAssessment)
    return <EmptyLogicCanvas quizType={draft?.L?.quizType ?? 'unknown'} />;
  const outputTemplate = L.outputTemplate;

  return (
    <section
      aria-label="Logic canvas"
      className="w-full max-w-md space-y-4 text-left"
    >
      <AssessmentEditor
        benchmarks={benchmarks}
        synthesisPrompt={synthesisPrompt}
        outputTemplate={String(outputTemplate)}
        onAddBenchmark={addBenchmark}
        onEditBenchmark={(bDraft: Benchmark) => {
          const full: AssessmentBenchmarkBenchmark = {
            id: bDraft.id,
            name: bDraft.name ?? '',
            description: bDraft.description ?? '',
            associatedQuestions: bDraft.associatedQuestions ?? [],
            scoringRange: bDraft.scoringRange ?? { min: 0, max: 10 },
            rubric: bDraft.rubric ?? { mode: 'default' },
          };
          updateBenchmark(full);
        }}
        onRemoveBenchmark={removeBenchmark}
        onChangePrompt={setSynthesisPrompt}
        onChangeTemplate={setOutputTemplate}
      />
    </section>
  );
}

type AssessmentLDraft = Extract<
  QuizDraftPayload['L'],
  { quizType: 'assessment-benchmark' }
>;
type Benchmark = NonNullable<
  NonNullable<AssessmentLDraft['benchmarks']>[number]
>;

function AssessmentEditor({
  benchmarks,
  synthesisPrompt,
  outputTemplate,
  onAddBenchmark,
  onEditBenchmark,
  onRemoveBenchmark,
  onChangePrompt,
  onChangeTemplate,
}: {
  benchmarks: Benchmark[];
  synthesisPrompt: string;
  outputTemplate: string;
  onAddBenchmark: () => void;
  onEditBenchmark: (b: Benchmark) => void;
  onRemoveBenchmark: (id: string) => void;
  onChangePrompt: (prompt: string) => void;
  onChangeTemplate: (t: AssessmentBenchmarkLogic['outputTemplate']) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-medium">Benchmarks</div>
        <Button size="sm" variant="secondary" onClick={onAddBenchmark}>
          Add Benchmark
        </Button>
      </div>
      <div className="space-y-2">
        {benchmarks.map(b => (
          <div key={b.id} className="rounded border p-3">
            <div className="mb-1 flex items-center justify-between">
              <Input
                value={b.name || ''}
                onChange={e => onEditBenchmark({ ...b, name: e.target.value })}
                placeholder="Name"
              />
              <Button
                size="icon"
                variant="ghost"
                onClick={() => onRemoveBenchmark(b.id)}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
            <Textarea
              value={b.description ?? ''}
              onChange={e =>
                onEditBenchmark({ ...b, description: e.target.value })
              }
              placeholder="Description (optional)"
            />
            <div className="text-xs text-gray-600">
              Questions linked: {b.associatedQuestions?.length ?? 0} • Range{' '}
              {b.scoringRange?.min ?? 0}-{b.scoringRange?.max ?? 10} • Rubric{' '}
              {b.rubric?.mode}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="text-sm font-medium">Synthesis Prompt</div>
        <Textarea
          placeholder="Synthesize benchmark scores into a scorecard..."
          value={synthesisPrompt}
          onChange={e => onChangePrompt(e.target.value)}
        />
        <div className="text-xs text-gray-600">
          This guides how the LLM compiles scores.
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-sm font-medium">Output</div>
        <Input
          placeholder="scorecard-table"
          value={outputTemplate}
          onChange={e =>
            onChangeTemplate(
              e.target.value as AssessmentBenchmarkLogic['outputTemplate']
            )
          }
        />
        <div className="text-xs text-gray-600">
          Simple preset or custom template.
        </div>
      </div>
    </div>
  );
}
