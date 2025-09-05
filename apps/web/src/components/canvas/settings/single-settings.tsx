import { Label } from '@aery/ui/components/label';
import SettingsSwitch from '@/components/common/settings-switch';
import { Input } from '@aery/ui/components/input';
import { Button } from '@aery/ui/components/button';
import { Trash2 } from 'lucide-react';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';

export default function SingleSettings({
  question,
}: {
  question: {
    id: string;
    type: 'single';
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
  // Eligibility routing moved to dedicated section; keep option label management here only
  return (
    <div className="space-y-4">
      <SettingsSwitch
        label="Allow multiple selections"
        defaultChecked={false}
        onCheckedChange={checked =>
          updateQuestionType(question.id, checked ? 'multi' : 'single')
        }
      />

      {/* Removed confusing 'Allow Null if Optional' setting; optionality handled by required flag */}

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
    </div>
  );
}
