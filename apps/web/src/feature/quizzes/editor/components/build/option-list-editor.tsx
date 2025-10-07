import { Button } from '@aery/ui/components/button';
import { Input } from '@aery/ui/components/input';
import { Trash2 } from 'lucide-react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';

type Option = {
  id: string;
  label: string;
};

export function OptionListEditor({
  questionId,
  options,
}: {
  questionId: string;
  options: Array<Option>;
}) {
  const updateOptionLabel = useQuizDraftStore(s => s.updateOptionLabel);
  const removeOption = useQuizDraftStore(s => s.removeOption);
  const addOption = useQuizDraftStore(s => s.addOption);

  return (
    <div className="space-y-2">
      {options.map((option, idx) => (
        <div key={option.id} className="space-y-2 rounded border p-2">
          <div className="flex items-center gap-2">
            <Input
              aria-label={`Option ${idx + 1}`}
              value={option.label}
              onChange={e => {
                const i = options.findIndex(o => o.id === option.id);
                if (i !== -1) updateOptionLabel(questionId, i, e.target.value);
              }}
              className="flex-1"
            />
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0"
              aria-label="Remove option"
              title="Remove option"
              disabled={options.length <= 1}
              onClick={() => {
                const i = options.findIndex(o => o.id === option.id);
                if (i !== -1) removeOption(questionId, i);
              }}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() => addOption(questionId)}
      >
        Add Option
      </Button>
    </div>
  );
}
