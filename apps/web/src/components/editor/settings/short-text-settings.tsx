import { Label } from '@aery/ui/components/label';
import { Input } from '@aery/ui/components/input';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';

type TextQuestionLike = {
  id: string;
  type: 'text';
  validation:
    | {
        minLength?: number;
        maxLength?: number;
        pattern?: string;
      }
    | undefined;
};

type NumberQuestionLike = {
  id: string;
  type: 'number';
  validation:
    | {
        minValue?: number;
        maxValue?: number;
        integer?: boolean;
      }
    | undefined;
};

export default function ShortTextSettings({
  question,
}: {
  question: TextQuestionLike | NumberQuestionLike;
}) {
  const setTextMinLength = useQuizDraftStore(s => s.setTextMinLength);
  const setTextMaxLength = useQuizDraftStore(s => s.setTextMaxLength);
  const setNumberMinValue = useQuizDraftStore(s => s.setNumberMinValue);
  const setNumberMaxValue = useQuizDraftStore(s => s.setNumberMaxValue);
  return (
    <div className="space-y-4">
      {question.type === 'text' ? (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="mb-2 block text-sm font-medium">Min length</Label>
            <Input
              type="number"
              min={0}
              step={1}
              value={question.validation?.minLength ?? 0}
              onChange={e => {
                const v = Number(e.target.value);
                setTextMinLength(question.id, Number.isNaN(v) ? 0 : v);
              }}
            />
          </div>
          <div>
            <Label className="mb-2 block text-sm font-medium">Max length</Label>
            <Input
              type="number"
              min={0}
              step={1}
              value={question.validation?.maxLength ?? 280}
              onChange={e => {
                const v = Number(e.target.value);
                setTextMaxLength(question.id, Number.isNaN(v) ? 280 : v);
              }}
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="mb-2 block text-sm font-medium">Min value</Label>
            <Input
              type="number"
              min={0}
              step="any"
              value={question.validation?.minValue ?? 0}
              onChange={e => {
                const v = Number(e.target.value);
                setNumberMinValue(question.id, Number.isNaN(v) ? 0 : v);
              }}
            />
          </div>
          <div>
            <Label className="mb-2 block text-sm font-medium">Max value</Label>
            <Input
              type="number"
              min={0}
              step="any"
              value={question.validation?.maxValue ?? 100}
              onChange={e => {
                const v = Number(e.target.value);
                setNumberMaxValue(question.id, Number.isNaN(v) ? 100 : v);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
