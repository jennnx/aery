import * as React from "react";
import type { MultiAnswer, Question } from "@aery/types";
import { validateAnswerForQuestion } from "@aery/types";

type Props = {
  question: Extract<Question, { type: "multi" }>;
  value: MultiAnswer | null;
  onChange: (val: MultiAnswer | null) => void;
};

export default function MultiQuestion({ question, value, onChange }: Props) {
  const selected = new Set(value ?? []);

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    const arr = Array.from(next);
    onChange(arr.length === 0 ? null : arr);
  };

  const validation =
    value === null ? null : validateAnswerForQuestion(question, value);
  const error = validation && !validation.valid ? validation.error : undefined;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2">
        {question.options.map((opt) => {
          const id = `${question.id}-${opt.id}`;
          const checked = selected.has(opt.id);
          return (
            <label
              key={opt.id}
              htmlFor={id}
              className="inline-flex items-center gap-2"
            >
              <input
                id={id}
                type="checkbox"
                checked={checked}
                onChange={() => toggle(opt.id)}
              />
              <span>{opt.label}</span>
            </label>
          );
        })}
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
