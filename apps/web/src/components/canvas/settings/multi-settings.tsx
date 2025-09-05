import { Label } from '@aery/ui/components/label';
import { Input } from '@aery/ui/components/input';
import SettingsSwitch from '@/components/common/settings-switch';
import { Button } from '@aery/ui/components/button';
import { Trash2 } from 'lucide-react';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';

export default function MultiSettings({
  question,
}: {
  question: {
    id: string;
    type: 'multi';
    validation: { minSelections?: number; maxSelections?: number } | undefined;
    options: Array<{ id: string; label: string }> | undefined;
    prompt: string;
    required: boolean;
    hintText?: string;
  };
}) {
  const updateQuestionType = useQuizDraftStore(s => s.updateQuestionType);
  const updateOptionLabel = useQuizDraftStore(s => s.updateOptionLabel);
  const removeOption = useQuizDraftStore(s => s.removeOption);
  const addOption = useQuizDraftStore(s => s.addOption);
  const setMinSelections = useQuizDraftStore(s => s.setMinSelections);
  const setMaxSelections = useQuizDraftStore(s => s.setMaxSelections);
  // Eligibility routing moved to dedicated section; keep option label and validation here
  return (
    <div className="space-y-4">
      <SettingsSwitch
        label="Allow multiple selections"
        checked={question.type === 'multi'}
        onCheckedChange={checked =>
          updateQuestionType(question.id, checked ? 'multi' : 'single')
        }
      />

      <div>
        <Label className="mb-2 block text-sm font-medium">Answer Options</Label>
        <div className="space-y-2">
          {(question.options ?? []).map((option, idx) => (
            <div key={option.id} className="space-y-2 rounded border p-2">
              <div className="flex items-center gap-2">
                <Input
                  value={option.label}
                  onChange={e =>
                    updateOptionLabel(question.id, idx, e.target.value)
                  }
                  className="flex-1"
                />
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0"
                  aria-label="Remove option"
                  title="Remove option"
                  onClick={() => removeOption(question.id, idx)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => addOption(question.id)}
          >
            Add Option
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="mb-2 block text-sm font-medium">
            Min selections
          </Label>
          <Input
            type="number"
            value={question.validation?.minSelections ?? 0}
            onChange={e => {
              const n = Number(e.target.value);
              const currentMax = question.validation?.maxSelections ?? 1;
              const min = Number.isFinite(n) && n >= 0 ? n : 0;
              setMinSelections(
                question.id,
                Math.min(min, Math.max(0, currentMax))
              );
            }}
          />
        </div>
        <div>
          <Label className="mb-2 block text-sm font-medium">
            Max selections
          </Label>
          <Input
            type="number"
            value={question.validation?.maxSelections ?? 1}
            onChange={e => {
              const n = Number(e.target.value);
              const raw = Number.isFinite(n)
                ? n
                : (question.validation?.maxSelections ?? 1);
              const min = question.validation?.minSelections ?? 0;
              setMaxSelections(question.id, Math.max(raw, min));
            }}
          />
        </div>
      </div>
    </div>
  );
}
