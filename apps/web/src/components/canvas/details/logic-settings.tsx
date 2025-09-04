import { Label } from '@aery/ui/components/label';
import { Select } from '@aery/ui/components/select';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import type { QuizType } from '@aery/types';
import { QUIZ_TYPE_LABELS } from '@aery/types';

export default function LogicSettings() {
  const quizType = useQuizDraftStore(s => s.draft?.L?.quizType);
  const setQuizType = useQuizDraftStore(s => s.setQuizType);

  return (
    <div className="space-y-4">
      <div className="text-xs font-semibold text-gray-500">Logic Settings</div>

      <div>
        <Label className="mb-1 block text-sm font-medium">Quiz Type</Label>
        <Select.Root
          value={quizType ?? 'assessment-benchmark'}
          onValueChange={(v: QuizType) => setQuizType(v)}
        >
          <Select.Trigger>
            <Select.Value>
              {(value: QuizType) => <span>{QUIZ_TYPE_LABELS[value]}</span>}
            </Select.Value>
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
                {Object.entries(QUIZ_TYPE_LABELS).map(([val, label]) => (
                  <Select.Item key={val} value={val}>
                    {label}
                  </Select.Item>
                ))}
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </div>
    </div>
  );
}
