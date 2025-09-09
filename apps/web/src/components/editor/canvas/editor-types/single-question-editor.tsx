import { Label } from '@aery/ui/components/label';
import type { Question } from '@aery/types';
import SettingsSwitch from '@/components/common/settings-switch';
import { OptionListEditor } from '@/components/editor/canvas/option-list-editor';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';

export function SingleQuestionEditor({
  question,
}: {
  question: Extract<Question, { type: 'single' }>;
}) {
  const updateQuestionType = useQuizDraftStore(s => s.updateQuestionType);

  return (
    <div className="space-y-4">
      <SettingsSwitch
        id={`allow-multi-${question.id}`}
        label="Allow multiple selections"
        defaultChecked={false}
        onCheckedChange={checked =>
          updateQuestionType(question.id, checked ? 'multi' : 'single')
        }
      />

      <div>
        <Label className="mb-2 block text-sm font-medium">Answer Options</Label>
        <OptionListEditor questionId={question.id} options={question.options} />
      </div>
    </div>
  );
}
