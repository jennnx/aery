import { Label } from "@aery/ui/components/label";
import { Switch } from "@aery/ui/components/switch";
import { Checkbox } from "@aery/ui/components/checkbox";
import { Input } from "@aery/ui/components/input";
import { Button } from "@aery/ui/components/button";
import { Trash2 } from "lucide-react";
import { useQuizDraftStore } from "@/hooks/use-quiz-draft-store";

export default function SingleSettings({
  question,
}: {
  question: {
    id: string;
    type: "single";
    validation: { allowNullIfOptional: boolean } | undefined;
    options: Array<{ id: string; label: string }> | undefined;
    prompt: string;
    required: boolean;
    hintText?: string;
  };
}) {
  const updateQuestionType = useQuizDraftStore((s) => s.updateQuestionType);
  const setAllowNullIfOptional = useQuizDraftStore(
    (s) => s.setAllowNullIfOptional,
  );
  const updateOptionLabel = useQuizDraftStore((s) => s.updateOptionLabel);
  const removeOption = useQuizDraftStore((s) => s.removeOption);
  const addOption = useQuizDraftStore((s) => s.addOption);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">Allow multiple selections</Label>
        <Checkbox
          defaultChecked={false}
          onCheckedChange={(checked) =>
            updateQuestionType(question.id, checked ? "multi" : "single")
          }
        />
      </div>

      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">Allow Null if Optional</Label>
        <Switch
          checked={Boolean(question.validation?.allowNullIfOptional)}
          onCheckedChange={(checked) =>
            setAllowNullIfOptional(question.id, Boolean(checked))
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
    </div>
  );
}
