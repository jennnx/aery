import { Input } from '@aery/ui/components/input';
import { Label } from '@aery/ui/components/label';
import type { Question } from '@aery/types';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';

export function TextQuestionEditor({
  question,
}: {
  question: Extract<Question, { type: 'text' }>;
}) {
  const setTextMinLength = useQuizDraftStore(s => s.setTextMinLength);
  const setTextMaxLength = useQuizDraftStore(s => s.setTextMaxLength);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label
            htmlFor={`text-min-${question.id}`}
            className="mb-2 block text-sm font-medium"
          >
            Min length
          </Label>
          <Input
            id={`text-min-${question.id}`}
            type="number"
            min={0}
            step={1}
            value={question.validation?.minLength ?? 0}
            max={question.validation?.maxLength ?? 280}
            onChange={e => {
              const v = Number.parseInt(e.target.value, 10);
              const next = Number.isFinite(v) && v >= 0 ? v : 0;
              const max = question.validation?.maxLength ?? 280;
              setTextMinLength(question.id, Math.min(next, max));
            }}
          />
        </div>
        <div>
          <Label
            htmlFor={`text-max-${question.id}`}
            className="mb-2 block text-sm font-medium"
          >
            Max length
          </Label>
          <Input
            id={`text-max-${question.id}`}
            type="number"
            min={question.validation?.minLength ?? 0}
            step={1}
            value={question.validation?.maxLength ?? 280}
            onChange={e => {
              const v = Number.parseInt(e.target.value, 10);
              const next = Number.isFinite(v) && v >= 0 ? v : 280;
              const min = question.validation?.minLength ?? 0;
              setTextMaxLength(question.id, Math.max(next, min));
            }}
          />
        </div>
      </div>

      <Input
        type="text"
        placeholder={question.placeholder ?? 'Enter your answer...'}
        className="w-full"
        readOnly
        aria-readonly="true"
      />
    </div>
  );
}
