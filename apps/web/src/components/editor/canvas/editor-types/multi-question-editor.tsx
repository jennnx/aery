import { Label } from '@aery/ui/components/label';
import { Input } from '@aery/ui/components/input';
import type { Question } from '@aery/types';
import SettingsSwitch from '@/components/common/settings-switch';
import { OptionListEditor } from '@/components/editor/canvas/option-list-editor';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';

export function MultiQuestionEditor({
  question,
}: {
  question: Extract<Question, { type: 'multi' }>;
}) {
  const updateQuestionType = useQuizDraftStore(s => s.updateQuestionType);
  const setMinSelections = useQuizDraftStore(s => s.setMinSelections);
  const setMaxSelections = useQuizDraftStore(s => s.setMaxSelections);
  const setAllowCustomInput = useQuizDraftStore(s => s.setAllowCustomInput);

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <SettingsSwitch
          label="Allow multiple selections"
          checked={question.type === 'multi'}
          onCheckedChange={checked =>
            updateQuestionType(question.id, checked ? 'multi' : 'single')
          }
        />
        <SettingsSwitch
          id={`allow-custom-${question.id}`}
          label="Allow users to enter custom answers"
          checked={Boolean(question.allowCustomInput)}
          onCheckedChange={checked =>
            setAllowCustomInput(question.id, Boolean(checked))
          }
        />
      </div>

      <div>
        <Label className="mb-2 block text-sm font-medium">Answer Options</Label>
        <OptionListEditor questionId={question.id} options={question.options} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="mb-2 block text-sm font-medium">
            Min selections
          </Label>
          <Input
            type="number"
            min={0}
            max={question.options.length}
            step={1}
            value={question.validation?.minSelections ?? 0}
            onChange={e => {
              const n = Number(e.target.value);
              const currentMax = question.validation?.maxSelections ?? 1;
              const maxAllowed = Math.max(
                0,
                Math.min(currentMax, question.options.length)
              );
              const min = Number.isFinite(n) && n >= 0 ? n : 0;
              setMinSelections(question.id, Math.min(min, maxAllowed));
            }}
          />
        </div>
        <div>
          <Label className="mb-2 block text-sm font-medium">
            Max selections
          </Label>
          <Input
            type="number"
            min={question.validation?.minSelections ?? 0}
            max={question.options.length}
            step={1}
            value={question.validation?.maxSelections ?? 1}
            onChange={e => {
              const n = Number(e.target.value);
              const raw = Number.isFinite(n)
                ? n
                : (question.validation?.maxSelections ?? 1);
              const min = question.validation?.minSelections ?? 0;
              const upper = question.options.length;
              setMaxSelections(
                question.id,
                Math.min(Math.max(raw, min), upper)
              );
            }}
          />
        </div>
      </div>
    </div>
  );
}
