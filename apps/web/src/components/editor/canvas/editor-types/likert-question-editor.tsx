import { Label } from '@aery/ui/components/label';
import { Input } from '@aery/ui/components/input';
import type { Question } from '@aery/types';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import SettingsSwitch from '@/components/common/settings-switch';

export function LikertQuestionEditor({
  question,
}: {
  question: Extract<Question, { type: 'likert' }>;
}) {
  const setLikertMin = useQuizDraftStore(s => s.setLikertMin);
  const setLikertMax = useQuizDraftStore(s => s.setLikertMax);
  const setLeft = useQuizDraftStore(s => s.setLikertLeftLabel);
  const setRight = useQuizDraftStore(s => s.setLikertRightLabel);
  const setAllowCustomInput = useQuizDraftStore(s => s.setAllowCustomInput);
  const rawMin = question.validation?.min ?? 1;
  const rawMax = question.validation?.max ?? 5;
  const start = Math.min(rawMin, rawMax);
  const end = Math.max(rawMin, rawMax);
  const MAX_POINTS = 11 as const;
  const count = Math.min(MAX_POINTS, Math.max(0, end - start + 1));
  const values = Array.from({ length: count }, (_, i) => start + i);
  return (
    <div className="space-y-4">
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
              const n = Number.parseInt(e.target.value, 10);
              const max = question.validation?.max ?? 5;
              const next = Number.isFinite(n) ? n : 1;
              setLikertMin(question.id, Math.min(next, max));
            }}
          />
        </div>
        <div>
          <Label className="mb-2 block text-sm font-medium">Max</Label>
          <Input
            type="number"
            value={question.validation?.max ?? 5}
            min={question.validation?.min ?? 1}
            max={(question.validation?.min ?? 1) + (MAX_POINTS - 1)}
            step={1}
            onChange={e => {
              const n = Number.parseInt(e.target.value, 10);
              const min = question.validation?.min ?? 1;
              const upper = min + (MAX_POINTS - 1);
              const next = Number.isFinite(n) ? n : 5;
              setLikertMax(question.id, Math.min(Math.max(next, min), upper));
            }}
          />
        </div>
      </div>
      <div className="flex items-center justify-between">
        {values.map(value => (
          <div key={value} className="flex flex-col items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-gray-300">
              <span className="text-sm">{value}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="mb-2 block text-sm font-medium">Left Label</Label>
          <Input
            type="text"
            value={question.leftLabel ?? ''}
            placeholder="e.g., Strongly Disagree"
            maxLength={64}
            onChange={e => setLeft(question.id, e.target.value)}
          />
        </div>
        <div>
          <Label className="mb-2 block text-sm font-medium">Right Label</Label>
          <Input
            type="text"
            value={question.rightLabel ?? ''}
            placeholder="e.g., Strongly Agree"
            maxLength={64}
            onChange={e => setRight(question.id, e.target.value)}
          />
        </div>
      </div>
      <div className="mt-2 flex justify-between text-xs text-gray-500">
        <span>{question.leftLabel ?? 'Left'}</span>
        <span>{question.rightLabel ?? 'Right'}</span>
      </div>

      <SettingsSwitch
        id={`allow-custom-${question.id}`}
        label="Allow users to type in their own answer"
        checked={Boolean(question.allowCustomInput)}
        onCheckedChange={checked => setAllowCustomInput(question.id, checked)}
      />
    </div>
  );
}
