import { Label } from "@aery/ui/components/label";
import { Input } from "@aery/ui/components/input";
import { useQuizDraftStore } from "@/hooks/use-quiz-draft-store";

export default function LikertSettings({
  question,
}: {
  question: {
    id: string;
    type: "likert";
    validation: { min?: number; max?: number } | undefined;
  };
}) {
  const setLikertMin = useQuizDraftStore((s) => s.setLikertMin);
  const setLikertMax = useQuizDraftStore((s) => s.setLikertMax);
  return (
    <div className="grid grid-cols-2 gap-3">
      <div>
        <Label className="text-sm font-medium mb-2 block">Min</Label>
        <Input
          type="number"
          value={question.validation?.min ?? 1}
          min={1}
          max={question.validation?.max ?? 5}
          step={1}
          onChange={(e) => {
            const n = Number.parseInt(e.target.value, 10);
            setLikertMin(question.id, Number.isFinite(n) ? n : 1);
          }}
        />
      </div>
      <div>
        <Label className="text-sm font-medium mb-2 block">Max</Label>
        <Input
          type="number"
          value={question.validation?.max ?? 5}
          min={question.validation?.min ?? 1}
          step={1}
          onChange={(e) => {
            const n = Number.parseInt(e.target.value, 10);
            setLikertMax(question.id, Number.isFinite(n) ? n : 5);
          }}
        />
      </div>
    </div>
  );
}
