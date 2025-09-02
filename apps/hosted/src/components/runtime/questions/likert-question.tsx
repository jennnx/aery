import * as React from "react";
import type { LikertAnswer, Question } from "@aery/types";
import { validateAnswerForQuestion } from "@aery/types";

type Props = {
  question: Extract<Question, { type: "likert" }>;
  value: LikertAnswer | null;
  onChange: (val: LikertAnswer | null) => void;
};

export default function LikertQuestion({ question, value, onChange }: Props) {
  const min = question.validation?.min ?? 1;
  const max = question.validation?.max ?? 5;
  const options = [] as Array<number>;
  for (let i = min; i <= max; i += 1) options.push(i);

  const validation =
    value === null ? null : validateAnswerForQuestion(question, value);
  const error = validation && !validation.valid ? validation.error : undefined;

  return (
    <div className="space-y-3">
      <div className="flex gap-2 flex-wrap">
        {options.map((n) => {
          const id = `${question.id}-${n}`;
          return (
            <label
              key={n}
              htmlFor={id}
              className="inline-flex items-center gap-2"
            >
              <input
                id={id}
                type="radio"
                name={question.id}
                checked={value === n}
                onChange={() => onChange(n)}
              />
              <span>{n}</span>
            </label>
          );
        })}
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
