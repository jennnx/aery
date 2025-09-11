import { Label } from '@aery/ui/components/label';
import { Input } from '@aery/ui/components/input';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';

export default function LikertSettings({
  question,
}: {
  question: {
    id: string;
    type: 'likert';
    validation: { min?: number; max?: number } | undefined;
    leftLabel?: string;
    rightLabel?: string;
  };
}) {
  const setLikertMin = useQuizDraftStore(s => s.setLikertMin);
  const setLikertMax = useQuizDraftStore(s => s.setLikertMax);
  const setLeft = useQuizDraftStore(s => s.setLikertLeftLabel);
  const setRight = useQuizDraftStore(s => s.setLikertRightLabel);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="mb-2 block text-sm font-medium">Min</Label>
          <Input
            type="number"
            value={question.validation?.min ?? 1}
            min={1}
            max={question.validation?.max ?? 5}
            step={1}
            onChange={e => {
              const n = (e.currentTarget as HTMLInputElement).valueAsNumber;
              setLikertMin(question.id, Number.isFinite(n) ? n : 1);
            }}
          />
        </div>
        <div>
          <Label className="mb-2 block text-sm font-medium">Max</Label>
          <Input
            type="number"
            value={question.validation?.max ?? 5}
            min={question.validation?.min ?? 1}
            step={1}
            onChange={e => {
              const n = (e.currentTarget as HTMLInputElement).valueAsNumber;
              setLikertMax(question.id, Number.isFinite(n) ? n : 5);
            }}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="mb-2 block text-sm font-medium">Left Label</Label>
          <Input
            type="text"
            value={question.leftLabel ?? ''}
            placeholder="e.g., Strongly Disagree"
            onChange={e => setLeft(question.id, e.target.value.trimStart())}
          />
        </div>
        <div>
          <Label className="mb-2 block text-sm font-medium">Right Label</Label>
          <Input
            type="text"
            value={question.rightLabel ?? ''}
            placeholder="e.g., Strongly Agree"
            onChange={e => setRight(question.id, e.target.value.trimStart())}
          />
        </div>
      </div>
    </div>
  );
}
