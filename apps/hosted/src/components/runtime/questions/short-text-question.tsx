import * as React from "react";
import type {
  Question,
  ShortTextNumberAnswer,
  ShortTextTextAnswer,
} from "@aery/types";
import { validateAnswerForQuestion, NumberInputSchema } from "@aery/types";

type Props = {
  question: Extract<Question, { type: "shortText" }>;
  value: ShortTextTextAnswer | ShortTextNumberAnswer | null;
  onChange: (val: ShortTextTextAnswer | ShortTextNumberAnswer | null) => void;
};

export default function ShortTextQuestion({
  question,
  value,
  onChange,
}: Props) {
  const [raw, setRaw] = React.useState<string>(value?.toString() ?? "");

  React.useEffect(() => {
    // Sync local when external value changes (e.g., Back or Clear)
    setRaw(value === null ? "" : String(value));
  }, [value]);

  const onTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setRaw(next);
    if (question.subtype === "text") {
      // Normalize empty to null if optional
      if (next.length === 0) onChange(null);
      else onChange(next);
      return;
    }
    // number subtype: attempt to coerce; only commit when finite
    if (next.trim() === "") {
      onChange(null);
      return;
    }
    const parsed = NumberInputSchema.safeParse(next);
    if (parsed.success && Number.isFinite(parsed.data)) {
      onChange(parsed.data);
    } else {
      // Keep invalid as null in store; UI shows error via validator below
      onChange(null);
    }
  };

  const validation =
    value === null ? null : validateAnswerForQuestion(question, value);
  const error = validation && !validation.valid ? validation.error : undefined;

  return (
    <div className="space-y-2">
      <input
        type={question.subtype === "number" ? "text" : "text"}
        value={raw}
        onChange={onTextChange}
        placeholder={question.placeholder}
        className="w-full border rounded px-3 py-2"
      />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
