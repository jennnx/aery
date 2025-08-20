import * as React from "react";
import type { Question, SingleAnswer } from "@aery/types";
import { validateAnswerForQuestion } from "@aery/types";

type Props = {
  question: Extract<Question, { type: "single" }>;
  value: SingleAnswer | null;
  onChange: (val: SingleAnswer | null) => void;
};

export default function SingleQuestion({ question, value, onChange }: Props) {
  const validation =
    value === null ? null : validateAnswerForQuestion(question, value);
  const error = validation && !validation.valid ? validation.error : undefined;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2">
        {question.options.map((opt) => {
          const id = `${question.id}-${opt.id}`;
          const checked = value === opt.id;
          return (
            <label
              key={opt.id}
              htmlFor={id}
              className="inline-flex items-center gap-2"
            >
              <input
                id={id}
                type="radio"
                name={question.id}
                checked={checked}
                onChange={() => onChange(opt.id)}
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
