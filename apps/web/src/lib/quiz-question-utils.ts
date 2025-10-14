import type { QuestionDraft } from '@aery/types';

export type SingleQ = Extract<QuestionDraft, { type: 'single' }>;
export type MultiQ = Extract<QuestionDraft, { type: 'multi' }>;
export type LikertQ = Extract<QuestionDraft, { type: 'likert' }>;
export type TextQ = Extract<QuestionDraft, { type: 'text' }>;
export type NumberQ = Extract<QuestionDraft, { type: 'number' }>;

export function isSingle(q: QuestionDraft): q is SingleQ {
  return q.type === 'single';
}
export function isMulti(q: QuestionDraft): q is MultiQ {
  return q.type === 'multi';
}
export function isLikert(q: QuestionDraft): q is LikertQ {
  return q.type === 'likert';
}
export function isText(q: QuestionDraft): q is TextQ {
  return q.type === 'text';
}
export function isNumber(q: QuestionDraft): q is NumberQ {
  return q.type === 'number';
}

export function generateQuestionId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );
}

export function createDefaultQuestion(
  kind: 'single' | 'multi' | 'likert' | 'text' | 'number',
  id: string
): QuestionDraft {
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
      } satisfies QuestionDraft;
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
      } satisfies QuestionDraft;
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
      } satisfies QuestionDraft;
      return q;
    }
    case 'text': {
      const q = {
        ...base,
        type: 'text',
        validation: { minLength: 0, maxLength: 280 },
        allowCustomInput: true,
      } satisfies QuestionDraft;
      return q;
    }
    case 'number': {
      const q = {
        ...base,
        type: 'number',
        validation: { minValue: 0, maxValue: 100, integer: false },
        allowCustomInput: true,
      } satisfies QuestionDraft;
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
