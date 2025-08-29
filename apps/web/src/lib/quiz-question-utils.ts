import type { Question } from "@aery/types";

export type SingleQ = Extract<Question, { type: "single" }>;
export type MultiQ = Extract<Question, { type: "multi" }>;
export type LikertQ = Extract<Question, { type: "likert" }>;
export type ShortTextQ = Extract<Question, { type: "shortText" }>;

export function isSingle(q: Question): q is SingleQ {
  return q.type === "single";
}
export function isMulti(q: Question): q is MultiQ {
  return q.type === "multi";
}
export function isLikert(q: Question): q is LikertQ {
  return q.type === "likert";
}
export function isShortText(q: Question): q is ShortTextQ {
  return q.type === "shortText";
}

export function generateQuestionId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? (crypto as unknown as { randomUUID: () => string }).randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createDefaultQuestion(
  kind: "single" | "multi" | "likert" | "shortText",
  id: string,
): Question {
  const base = {
    id,
    prompt: "New question",
    required: true,
  } as const;

  if (kind === "single") {
    const q = {
      ...base,
      type: "single",
      validation: { allowNullIfOptional: false },
      options: [
        { id: `${id}-a`, label: "Option A" },
        { id: `${id}-b`, label: "Option B" },
      ],
    } satisfies Question;
    return q;
  }

  if (kind === "multi") {
    const q = {
      ...base,
      type: "multi",
      validation: { minSelections: 0, maxSelections: 2 },
      options: [
        { id: `${id}-1`, label: "Option 1" },
        { id: `${id}-2`, label: "Option 2" },
      ],
    } satisfies Question;
    return q;
  }

  if (kind === "likert") {
    const q = {
      ...base,
      type: "likert",
      validation: { min: 1, max: 5 },
    } satisfies Question;
    return q;
  }

  const q = {
    ...base,
    type: "shortText",
    subtype: "text",
    validation: { minLength: 0, maxLength: 280 },
  } satisfies Question;
  return q;
}

export function updateQuestionInPlace(
  questions: Array<Question> | undefined,
  questionId: string,
  fn: (q: Question) => void,
): void {
  if (!Array.isArray(questions)) return;
  const q = questions.find((x) => x.id === questionId);
  if (!q) return;
  fn(q);
}

export type ShortTextTextValidation = {
  minLength: number;
  maxLength: number;
  pattern?: string;
};
export type ShortTextNumberValidation = {
  minValue?: number;
  maxValue?: number;
  integer?: boolean;
};
