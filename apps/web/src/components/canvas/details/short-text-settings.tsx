import { Label } from "@aery/ui/components/label";
import { Input } from "@aery/ui/components/input";
import { Select } from "@aery/ui/components/select";
import { useQuizDraftStore } from "@/hooks/use-quiz-draft-store";

export default function ShortTextSettings({
  question,
}: {
  question: {
    id: string;
    type: "shortText";
    subtype: "text" | "number";
    validation:
      | {
          minLength?: number;
          maxLength?: number;
          pattern?: string;
          minValue?: number;
          maxValue?: number;
          integer?: boolean;
        }
      | undefined;
  };
}) {
  const setShortTextSubtype = useQuizDraftStore((s) => s.setShortTextSubtype);
  const setTextMinLength = useQuizDraftStore((s) => s.setTextMinLength);
  const setTextMaxLength = useQuizDraftStore((s) => s.setTextMaxLength);
  const setNumberMinValue = useQuizDraftStore((s) => s.setNumberMinValue);
  const setNumberMaxValue = useQuizDraftStore((s) => s.setNumberMaxValue);
  return (
    <div className="space-y-4">
      <div>
        <Label className="text-sm font-medium mb-2 block">Subtype</Label>
        <Select.Root
          key={question.id}
          value={question.subtype}
          onValueChange={(val: "text" | "number") =>
            setShortTextSubtype(question.id, val)
          }
        >
          <Select.Trigger>
            <Select.Value>
              {(value: string) => (
                <span>
                  {typeof value === "string"
                    ? value.charAt(0).toUpperCase() + value.slice(1)
                    : "Select a value"}
                </span>
              )}
            </Select.Value>
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner
              className="outline-none select-none z-[9999]"
              side="bottom"
              align="center"
              sideOffset={8}
              positionMethod="absolute"
            >
              <Select.Popup>
                <Select.Item value="text">Text</Select.Item>
                <Select.Item value="number">Number</Select.Item>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </div>

      {question.subtype === "text" ? (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-sm font-medium mb-2 block">Min length</Label>
            <Input
              type="number"
              min={0}
              step={1}
              value={question.validation?.minLength ?? 0}
              onChange={(e) => {
                const v = Number(e.target.value);
                setTextMinLength(question.id, Number.isNaN(v) ? 0 : v);
              }}
            />
          </div>
          <div>
            <Label className="text-sm font-medium mb-2 block">Max length</Label>
            <Input
              type="number"
              min={0}
              step={1}
              value={question.validation?.maxLength ?? 280}
              onChange={(e) => {
                const v = Number(e.target.value);
                setTextMaxLength(question.id, Number.isNaN(v) ? 280 : v);
              }}
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-sm font-medium mb-2 block">Min value</Label>
            <Input
              type="number"
              min={0}
              step="any"
              value={question.validation?.minValue ?? 0}
              onChange={(e) => {
                const v = Number(e.target.value);
                setNumberMinValue(question.id, Number.isNaN(v) ? 0 : v);
              }}
            />
          </div>
          <div>
            <Label className="text-sm font-medium mb-2 block">Max value</Label>
            <Input
              type="number"
              min={0}
              step="any"
              value={question.validation?.maxValue ?? 100}
              onChange={(e) => {
                const v = Number(e.target.value);
                setNumberMaxValue(question.id, Number.isNaN(v) ? 100 : v);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
