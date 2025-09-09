import { Input } from '@aery/ui/components/input';
import { Label } from '@aery/ui/components/label';
import type { Question } from '@aery/types';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';

export function NumberQuestionEditor({
  question,
}: {
  question: Extract<Question, { type: 'number' }>;
}) {
  const setNumberMinValue = useQuizDraftStore(s => s.setNumberMinValue);
  const setNumberMaxValue = useQuizDraftStore(s => s.setNumberMaxValue);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label
            htmlFor={`number-min-${question.id}`}
            className="mb-2 block text-sm font-medium"
          >
            Min value
          </Label>
          <Input
            id={`number-min-${question.id}`}
            type="number"
            min={0}
            max={question.validation?.maxValue ?? 100}
            step="any"
            value={question.validation?.minValue ?? 0}
            onChange={e => {
              const v = Number(e.target.value);
              const next = Number.isFinite(v) ? v : 0;
              const max = question.validation?.maxValue ?? 100;
              setNumberMinValue(question.id, Math.min(next, max));
            }}
          />
        </div>
        <div>
          <Label
            htmlFor={`number-max-${question.id}`}
            className="mb-2 block text-sm font-medium"
          >
            Max value
          </Label>
          <Input
            id={`number-max-${question.id}`}
            type="number"
            min={question.validation?.minValue ?? 0}
            step="any"
            value={question.validation?.maxValue ?? 100}
            onChange={e => {
              const v = Number(e.target.value);
              const next = Number.isFinite(v) ? v : 100;
              const min = question.validation?.minValue ?? 0;
              setNumberMaxValue(question.id, Math.max(next, min));
            }}
          />
        </div>
      </div>

      <Input
        type="number"
        placeholder={question.placeholder ?? 'Enter a number...'}
        className="w-full"
        readOnly
        aria-readonly="true"
      />
    </div>
  );
}
