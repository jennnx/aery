import type { QuestionDraft } from '@aery/types';
import { Field, FieldGroup, FieldLabel } from '@aery/ui/components/field';
import { Input } from '@aery/ui/components/input';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';

export function LikertQuestionEditor({
  question,
}: {
  question: Extract<QuestionDraft, { type: 'likert' }>;
}) {
  const setLikertMin = useQuizDraftStore(s => s.setLikertMin);
  const setLikertMax = useQuizDraftStore(s => s.setLikertMax);
  const setLeft = useQuizDraftStore(s => s.setLikertLeftLabel);
  const setRight = useQuizDraftStore(s => s.setLikertRightLabel);
  const rawMin = question.validation?.min ?? 1;
  const rawMax = question.validation?.max ?? 5;
  const start = Math.min(rawMin, rawMax);
  const end = Math.max(rawMin, rawMax);
  const MaxPoints = 11 as const;
  const count = Math.min(MaxPoints, Math.max(0, end - start + 1));
  const values = Array.from({ length: count }, (_, i) => start + i);

  return (
    <FieldGroup>
      <FieldGroup className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel className="text-sm font-medium">Min</FieldLabel>
          <Input
            type="number"
            value={question.validation?.min ?? 1}
            min={1}
            max={question.validation?.max ?? 5}
            step={1}
            onChange={e => {
              const n = Number.parseInt(e.target.value, 10);
              const max = question.validation?.max ?? 5;
              const next = Number.isFinite(n) ? n : 1;
              setLikertMin(question.id, Math.min(next, max));
            }}
          />
        </Field>
        <Field>
          <FieldLabel className="text-sm font-medium">Max</FieldLabel>
          <Input
            type="number"
            value={question.validation?.max ?? 5}
            min={question.validation?.min ?? 1}
            max={(question.validation?.min ?? 1) + (MaxPoints - 1)}
            step={1}
            onChange={e => {
              const n = Number.parseInt(e.target.value, 10);
              const min = question.validation?.min ?? 1;
              const upper = min + (MaxPoints - 1);
              const next = Number.isFinite(n) ? n : 5;
              setLikertMax(question.id, Math.min(Math.max(next, min), upper));
            }}
          />
        </Field>
      </FieldGroup>

      <div className="flex items-center justify-between">
        {values.map(value => (
          <div key={value} className="flex flex-col items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-gray-300">
              <span className="text-sm">{value}</span>
            </div>
          </div>
        ))}
      </div>

      <FieldGroup className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel className="text-sm font-medium">Left Label</FieldLabel>
          <Input
            type="text"
            value={question.leftLabel ?? ''}
            placeholder="e.g., Strongly Disagree"
            maxLength={64}
            onChange={e => setLeft(question.id, e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel className="text-sm font-medium">Right Label</FieldLabel>
          <Input
            type="text"
            value={question.rightLabel ?? ''}
            placeholder="e.g., Strongly Agree"
            maxLength={64}
            onChange={e => setRight(question.id, e.target.value)}
          />
        </Field>
      </FieldGroup>
    </FieldGroup>
  );
}
