import { Label } from "@aery/ui/components/label";
import { Input } from "@aery/ui/components/input";
import { Checkbox } from "@aery/ui/components/checkbox";
import { Button } from "@aery/ui/components/button";
import { Trash2 } from "lucide-react";
import { useQuizDraftStore } from "@/hooks/use-quiz-draft-store";

export default function MultiSettings({
  question,
}: {
  question: {
    id: string;
    type: "multi";
    validation: { minSelections?: number; maxSelections?: number } | undefined;
    options: Array<{ id: string; label: string }> | undefined;
    prompt: string;
    required: boolean;
    hintText?: string;
  };
}) {
  const updateQuestionType = useQuizDraftStore((s) => s.updateQuestionType);
  const updateOptionLabel = useQuizDraftStore((s) => s.updateOptionLabel);
  const removeOption = useQuizDraftStore((s) => s.removeOption);
  const addOption = useQuizDraftStore((s) => s.addOption);
  const setMinSelections = useQuizDraftStore((s) => s.setMinSelections);
  const setMaxSelections = useQuizDraftStore((s) => s.setMaxSelections);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">Allow multiple selections</Label>
        <Checkbox
          defaultChecked={true}
          onCheckedChange={(checked) =>
            updateQuestionType(question.id, checked ? "multi" : "single")
          }
        />
      </div>

      <div>
        <Label className="text-sm font-medium mb-2 block">Answer Options</Label>
        <div className="space-y-2">
          {(question.options ?? []).map((option, idx) => (
            <div key={option.id} className="flex items-center gap-2">
              <Input
                value={option.label}
                onChange={(e) =>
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
          <Label className="text-sm font-medium mb-2 block">
            Min selections
          </Label>
          <Input
            type="number"
            value={question.validation?.minSelections ?? 0}
            onChange={(e) => {
              const n = Number(e.target.value);
              setMinSelections(question.id, Number.isNaN(n) ? 0 : n);
            }}
          />
        </div>
        <div>
          <Label className="text-sm font-medium mb-2 block">
            Max selections
          </Label>
          <Input
            type="number"
            value={question.validation?.maxSelections ?? 1}
            onChange={(e) => {
              const n = Number(e.target.value);
              const fallback = question.validation?.maxSelections ?? 1;
              setMaxSelections(question.id, Number.isNaN(n) ? fallback : n);
            }}
          />
        </div>
      </div>
    </div>
  );
}
