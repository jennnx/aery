import { useMemo, useState } from 'react';
import { Card } from '@aery/ui/components/card';
import { Button } from '@aery/ui/components/button';
import { Label } from '@aery/ui/components/label';
import { Textarea } from '@aery/ui/components/textarea';
import { Select } from '@aery/ui/components/select';
import { Input } from '@aery/ui/components/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@aery/ui/components/dialog';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import type {
  AssessmentBenchmarkBenchmark,
  AssessmentBenchmarkLogic,
} from '@aery/types';
import { toast } from '@aery/ui/components/sonner';

const MAX_BENCHMARKS = 8 as const;

export function AssessmentSettings() {
  const draft = useQuizDraftStore(s => s.draft);
  const quizType = draft?.L?.quizType;
  const L = draft?.L as AssessmentBenchmarkLogic | undefined;
  const isAssessment = quizType === 'assessment-benchmark';
  const benchmarks = isAssessment ? (L?.benchmarks ?? []) : [];
  const synthesisPrompt = isAssessment ? (L?.synthesisPrompt ?? '') : '';
  const outputTemplate = isAssessment ? (L?.outputTemplate as string) : '';

  const addBenchmark = useQuizDraftStore(s => s.addBenchmark);
  const updateBenchmark = useQuizDraftStore(s => s.updateBenchmark);
  const removeBenchmark = useQuizDraftStore(s => s.removeBenchmark);
  const assignQuestionToBenchmark = useQuizDraftStore(
    s => s.assignQuestionToBenchmark
  );
  const setSynthesisPrompt = useQuizDraftStore(s => s.setSynthesisPrompt);
  const setOutputTemplate = useQuizDraftStore(s => s.setOutputTemplate);

  const questions = useQuizDraftStore(s => s.draft?.Q ?? []);
  const questionOptions = useMemo(
    () => questions.map(q => ({ id: q.id, label: q.prompt })),
    [questions]
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AssessmentBenchmarkBenchmark | null>(
    null
  );

  if (!isAssessment) return null;

  const handleOpenNew = () => {
    if ((benchmarks?.length ?? 0) >= MAX_BENCHMARKS) {
      toast('Maximum of 8 benchmarks allowed');
      return;
    }
    addBenchmark();
    // Open editor on the newly added item
    setTimeout(() => {
      const last = (
        useQuizDraftStore.getState().draft?.L as
          | AssessmentBenchmarkLogic
          | undefined
      )?.benchmarks?.slice(-1)[0];
      if (last) {
        setEditing(last);
        setModalOpen(true);
      }
    }, 0);
  };

  const handleEdit = (b: AssessmentBenchmarkBenchmark) => {
    setEditing(b);
    setModalOpen(true);
  };

  const handleRemove = (id: string) => {
    removeBenchmark(id);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label className="text-sm font-medium">Benchmarks</Label>
        <Card
          role="button"
          tabIndex={0}
          className="hover:bg-accent cursor-pointer p-3"
          onClick={handleOpenNew}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              if (e.key === ' ') e.preventDefault();
              handleOpenNew();
            }
          }}
          aria-haspopup="dialog"
          aria-expanded={modalOpen}
        >
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium">Add or Edit Benchmarks</div>
            <div className="text-muted-foreground text-xs">
              {benchmarks.length} item{benchmarks.length === 1 ? '' : 's'}
            </div>
          </div>
        </Card>

        <div className="space-y-2">
          {benchmarks.map(b => (
            <div
              key={b.id}
              className="flex items-center justify-between rounded border p-2"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">
                  {b.name || 'Untitled'}
                </div>
                <div className="text-muted-foreground truncate text-xs">
                  Q linked: {b.associatedQuestions?.length ?? 0} • Range{' '}
                  {b.scoringRange?.min ?? 0}-{b.scoringRange?.max ?? 10} •
                  Rubric {b.rubric?.mode}
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleEdit(b)}
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleRemove(b.id)}
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-medium">Synthesis Prompt</Label>
        <Textarea
          placeholder="Synthesize benchmark scores into a scorecard. Calculate overall as average. Provide personalized advice."
          value={synthesisPrompt}
          onChange={e => setSynthesisPrompt(e.target.value)}
        />
        <div className="text-xs text-gray-600">
          This prompt guides how the LLM compiles benchmark scores into a
          personalized narrative.
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-medium">Output</Label>
        <Select.Root
          value={outputTemplate}
          onValueChange={(v: string) =>
            setOutputTemplate(v as AssessmentBenchmarkLogic['outputTemplate'])
          }
        >
          <Select.Trigger aria-label="Output template">
            <Select.Value />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner
              className="z-[9999] outline-none select-none"
              side="bottom"
              align="center"
              sideOffset={8}
              positionMethod="absolute"
            >
              <Select.Popup>
                <Select.Item value="scorecard-table">
                  <Select.ItemText>Scorecard (table)</Select.ItemText>
                </Select.Item>
                <Select.Item value="bar-chart">
                  <Select.ItemText>Bar chart (beta)</Select.ItemText>
                </Select.Item>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
        <div className="text-xs text-gray-600">
          Preview shows a sample rendering.
        </div>
      </div>

      <EditBenchmarkModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        benchmark={editing}
        onChange={b => setEditing(b)}
        onSave={b => {
          if (!b) return setModalOpen(false);
          if (!b.name || !b.name.trim()) {
            toast('Benchmark name is required');
            return;
          }
          if ((b.associatedQuestions?.length ?? 0) === 0) {
            toast(
              'Tip: Link at least one question for better scoring. You can still save without links.'
            );
          }
          updateBenchmark(b);
          setModalOpen(false);
        }}
        onAssignQuestion={(bId, qId) => assignQuestionToBenchmark(bId, qId)}
        questionOptions={questionOptions}
      />
    </div>
  );
}

function EditBenchmarkModal({
  open,
  onOpenChange,
  benchmark,
  onChange,
  onSave,
  onAssignQuestion,
  questionOptions,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  benchmark: AssessmentBenchmarkBenchmark | null;
  onChange: (next: AssessmentBenchmarkBenchmark | null) => void;
  onSave: (next: AssessmentBenchmarkBenchmark | null) => void;
  onAssignQuestion: (benchmarkId: string, questionId: string) => void;
  questionOptions: Array<{ id: string; label: string }>;
}) {
  if (!benchmark) return null;
  const b = benchmark;
  const setField = <K extends keyof AssessmentBenchmarkBenchmark>(
    key: K,
    value: AssessmentBenchmarkBenchmark[K]
  ) => onChange({ ...b, [key]: value } as AssessmentBenchmarkBenchmark);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[90vw] md:max-w-[900px]">
        <DialogHeader>
          <DialogTitle>Edit Benchmark</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label className="text-sm font-medium">Name</Label>
            <Input
              placeholder="e.g., Strategy Alignment"
              value={b.name}
              onChange={e => setField('name', e.target.value)}
            />
            <Label className="text-sm font-medium">Description</Label>
            <Textarea
              placeholder="Brief overview (optional)"
              value={b.description ?? ''}
              onChange={e => setField('description', e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-sm font-medium">Min</Label>
                <Input
                  type="number"
                  value={b.scoringRange.min}
                  onChange={e => {
                    const next = Number(e.target.value);
                    if (Number.isNaN(next)) return;
                    setField('scoringRange', {
                      ...b.scoringRange,
                      min: Math.min(next, b.scoringRange.max),
                    });
                  }}
                />
              </div>
              <div>
                <Label className="text-sm font-medium">Max</Label>
                <Input
                  type="number"
                  value={b.scoringRange.max}
                  onChange={e => {
                    const next = Number(e.target.value);
                    if (Number.isNaN(next)) return;
                    setField('scoringRange', {
                      ...b.scoringRange,
                      max: Math.max(next, b.scoringRange.min),
                    });
                  }}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Rubric</Label>
              <div className="flex items-center gap-2">
                <Button
                  variant={b.rubric.mode === 'default' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setField('rubric', { mode: 'default' })}
                >
                  Default
                </Button>
                <Button
                  variant={b.rubric.mode === 'custom' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() =>
                    setField('rubric', {
                      mode: 'custom',
                      prompt:
                        b.rubric.mode === 'custom'
                          ? (b.rubric.prompt ?? '')
                          : '',
                    })
                  }
                >
                  Custom Prompt
                </Button>
              </div>
              {b.rubric.mode === 'custom' && (
                <Textarea
                  className="mt-2"
                  placeholder="Enter custom scoring prompt for this benchmark"
                  value={
                    b.rubric.mode === 'custom' ? (b.rubric.prompt ?? '') : ''
                  }
                  onChange={e =>
                    setField('rubric', {
                      mode: 'custom',
                      prompt: e.target.value,
                    })
                  }
                />
              )}
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">Link Questions</Label>
            <div className="space-y-2">
              {questionOptions.map(q => {
                const isLinked = (b.associatedQuestions ?? []).includes(q.id);
                return (
                  <div
                    key={q.id}
                    className="flex items-center justify-between rounded border p-2"
                  >
                    <div className="min-w-0 truncate text-sm">{q.label}</div>
                    <Button
                      size="sm"
                      variant={isLinked ? 'default' : 'outline'}
                      onClick={() => onAssignQuestion(b.id, q.id)}
                    >
                      {isLinked ? 'Linked' : 'Link'}
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={() => onSave(b)}>Save</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default AssessmentSettings;
