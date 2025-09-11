import type { Question } from '@aery/types';

export type SingleQ = Extract<Question, { type: 'single' }>;
export type MultiQ = Extract<Question, { type: 'multi' }>;
export type LikertQ = Extract<Question, { type: 'likert' }>;
export type TextQ = Extract<Question, { type: 'text' }>;
export type NumberQ = Extract<Question, { type: 'number' }>;

export function isSingle(q: Question): q is SingleQ {
  return q.type === 'single';
}
export function isMulti(q: Question): q is MultiQ {
  return q.type === 'multi';
}
export function isLikert(q: Question): q is LikertQ {
  return q.type === 'likert';
}
export function isText(q: Question): q is TextQ {
  return q.type === 'text';
}
export function isNumber(q: Question): q is NumberQ {
  return q.type === 'number';
}

export function generateQuestionId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );
}

export function createDefaultQuestion(
  kind: 'single' | 'multi' | 'likert' | 'text' | 'number',
  id: string
): Question {
  const base = {
    id,
    prompt: 'New question',
    required: true,
  } as const;

  switch (kind) {
    case 'single': {
      const q = {
        ...base,
        type: 'single',
        allowCustomInput: false,
        options: [
          { id: `${id}-a`, label: 'Option A' },
          { id: `${id}-b`, label: 'Option B' },
        ],
      } satisfies Question;
      return q;
    }
    case 'multi': {
      const q = {
        ...base,
        type: 'multi',
        validation: { minSelections: 0, maxSelections: 2 },
        allowCustomInput: false,
        options: [
          { id: `${id}-1`, label: 'Option 1' },
          { id: `${id}-2`, label: 'Option 2' },
        ],
      } satisfies Question;
      return q;
    }
    case 'likert': {
      const q = {
        ...base,
        type: 'likert',
        validation: { min: 1, max: 5 },
        allowCustomInput: false,
        leftLabel: 'Strongly Disagree',
        rightLabel: 'Strongly Agree',
      } satisfies Question;
      return q;
    }
    case 'text': {
      const q = {
        ...base,
        type: 'text',
        validation: { minLength: 0, maxLength: 280 },
        allowCustomInput: true,
      } satisfies Question;
      return q;
    }
    case 'number': {
      const q = {
        ...base,
        type: 'number',
        validation: { minValue: 0, maxValue: 100, integer: false },
        allowCustomInput: true,
      } satisfies Question;
      return q;
    }
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

// Removed unused helper updateQuestionInPlace

export type TextValidation = {
  minLength: number;
  maxLength: number;
  pattern?: string;
};
export type NumberValidation = {
  minValue?: number;
  maxValue?: number;
  integer?: boolean;
};
