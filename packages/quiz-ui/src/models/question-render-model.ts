import type { ImageVariant, QuestionDraft, QuestionRelease } from '@aery/types';

export type QuestionRenderKind = 'single' | 'multi' | 'likert' | 'text' | 'number';

export type QuestionRenderModel = {
  kind: QuestionRenderKind;
  prompt: string;
  hint?: string;
  options?: Array<{ id: string; label: string; selected?: boolean }>;
  input?: {
    placeholder?: string;
    type?: 'text' | 'number' | 'email';
    min?: number;
    max?: number;
    step?: number | 'any';
  };
  canSubmit: boolean;
  canSkip: boolean;
  disabled?: boolean;
  allowTyping?: boolean;
  scale?: { min: number; max: number; leftLabel?: string; rightLabel?: string };
  validation?: {
    maxSelections?: number;
  };
  preview: boolean;
  images?: ImageVariant[];
};

function buildBase(prompt: string, hint: string | undefined, images?: ImageVariant[]) {
  return { prompt, hint, images };
}

function buildSingle(
  question: Extract<QuestionRelease | QuestionDraft, { type: 'single' }>,
  answer: unknown,
  allowSkip: boolean,
  disabled: boolean | undefined,
  preview: boolean | undefined
): QuestionRenderModel {
  const optionIds = new Set((question.options ?? []).map(o => o.id));
  let valueStr = '';
  let selectedOptionId: string | null = null;
  if (answer && typeof answer === 'object' && 'source' in (answer as Record<string, unknown>)) {
    const a = answer as {
      source: 'option' | 'custom';
      optionId?: string;
      text?: string;
    };
    if (a.source === 'option' && a.optionId) selectedOptionId = a.optionId;
    if (a.source === 'custom') valueStr = String(a.text ?? '');
  }
  const options = (question.options ?? []).map(o => ({
    id: o.id,
    label: o.label,
    selected: selectedOptionId === o.id,
  }));
  const allowCustomInput = Boolean(question.allowCustomInput);
  const hasSelection =
    (selectedOptionId !== null && optionIds.has(selectedOptionId)) ||
    (allowCustomInput && valueStr.trim().length > 0);
  const input = {
    placeholder: allowCustomInput
      ? 'Or enter your own answer'
      : 'Choose from one of the options above',
  } as const;
  return {
    kind: 'single',
    ...buildBase(question.prompt ?? 'Untitled question', question.hintText, question.images),
    options,
    input,
    canSubmit: hasSelection || allowSkip,
    canSkip: allowSkip,
    disabled: Boolean(disabled),
    allowTyping: allowCustomInput && !disabled,
    preview: Boolean(preview),
  };
}

function buildMulti(
  question: Extract<QuestionRelease | QuestionDraft, { type: 'multi' }>,
  answer: unknown,
  allowSkip: boolean,
  disabled: boolean | undefined,
  preview: boolean | undefined
): QuestionRenderModel {
  const selected = new Set<string>();
  let hasCustom = false;
  if (Array.isArray(answer)) {
    for (const v of answer as Array<unknown>) {
      if (v && typeof v === 'object' && 'source' in (v as Record<string, unknown>)) {
        const entry = v as {
          source: 'option' | 'custom';
          optionId?: string;
          text?: string;
        };
        if (entry.source === 'option' && entry.optionId) {
          selected.add(entry.optionId);
        } else if (
          entry.source === 'custom' &&
          typeof entry.text === 'string' &&
          entry.text.trim().length > 0
        )
          hasCustom = true;
      }
    }
  }
  const options = (question.options ?? []).map(o => ({
    id: o.id,
    label: o.label,
    selected: selected.has(o.id),
  }));
  const allowCustomInput = Boolean(question.allowCustomInput);
  const canSubmit = selected.size > 0 || (allowCustomInput && hasCustom) || allowSkip;
  const input = {
    placeholder: allowCustomInput
      ? 'Or enter your own answer'
      : 'Choose from one of the options above',
  } as const;
  const maxSelections = question.validation?.maxSelections;
  return {
    kind: 'multi',
    ...buildBase(question.prompt ?? 'Untitled question', question.hintText, question.images),
    options,
    input,
    canSubmit,
    canSkip: allowSkip,
    disabled: Boolean(disabled),
    allowTyping: allowCustomInput && !disabled,
    validation: maxSelections !== undefined ? { maxSelections } : undefined,
    preview: Boolean(preview),
  };
}

function buildLikert(
  question: Extract<QuestionRelease | QuestionDraft, { type: 'likert' }>,
  answer: unknown,
  allowSkip: boolean,
  disabled: boolean | undefined,
  preview: boolean | undefined
): QuestionRenderModel {
  const min = question.validation?.min ?? 1;
  const max = question.validation?.max ?? 5;
  const valueStr = typeof answer === 'number' || typeof answer === 'string' ? String(answer) : '';
  const trimmed = valueStr.trim();
  const n = Number(trimmed);
  const canSubmit = allowSkip || (trimmed.length > 0 && Number.isFinite(n) && n >= min && n <= max);
  return {
    kind: 'likert',
    ...buildBase(question.prompt ?? 'Untitled question', question.hintText, question.images),
    input: {
      type: 'number',
      min,
      max,
      step: 1,
      placeholder: question.allowCustomInput
        ? 'Or enter your own answer'
        : `Enter a number between ${min} and ${max}`,
    } as const,
    scale: {
      min,
      max,
      leftLabel: question.leftLabel,
      rightLabel: question.rightLabel,
    },
    canSubmit,
    canSkip: allowSkip,
    disabled: Boolean(disabled),
    allowTyping: Boolean(question.allowCustomInput) && !disabled,
    preview: Boolean(preview),
  };
}

function buildText(
  question: Extract<QuestionRelease | QuestionDraft, { type: 'text' }>,
  answer: unknown,
  allowSkip: boolean,
  disabled: boolean | undefined,
  preview: boolean | undefined
): QuestionRenderModel {
  const value = typeof answer === 'string' ? answer : '';
  const isWorkEmail = question.validation?.format === 'workEmail';
  return {
    kind: 'text',
    ...buildBase(question.prompt ?? 'Untitled question', question.hintText, question.images),
    input: {
      type: isWorkEmail ? 'email' : 'text',
      placeholder:
        question.placeholder ?? (isWorkEmail ? 'Enter your work email' : 'Type your answer'),
    },
    canSubmit: value.trim().length > 0 || allowSkip,
    canSkip: allowSkip,
    disabled: Boolean(disabled),
    allowTyping: !disabled,
    preview: Boolean(preview),
  };
}

function buildNumber(
  question: Extract<QuestionRelease | QuestionDraft, { type: 'number' }>,
  answer: unknown,
  allowSkip: boolean,
  disabled: boolean | undefined,
  preview: boolean | undefined
): QuestionRenderModel {
  const value = typeof answer === 'number' || typeof answer === 'string' ? String(answer) : '';
  return {
    kind: 'number',
    ...buildBase(question.prompt ?? 'Untitled question', question.hintText, question.images),
    input: {
      type: 'number',
      min: question.validation?.minValue,
      max: question.validation?.maxValue,
      step: question.validation?.integer ? 1 : 'any',
      placeholder: question.placeholder ?? 'Type your answer',
    },
    canSubmit: value.trim().length > 0 || allowSkip,
    canSkip: allowSkip,
    disabled: Boolean(disabled),
    allowTyping: !disabled,
    preview: Boolean(preview),
  };
}

export function buildQuestionRenderModel(args: {
  question: QuestionRelease | QuestionDraft;
  answer: unknown;
  allowSkip: boolean;
  disabled?: boolean;
  preview?: boolean;
}): QuestionRenderModel {
  const { question, answer, allowSkip, disabled, preview } = args;
  if (question.type === 'single')
    return buildSingle(question, answer, allowSkip, disabled, preview);
  if (question.type === 'multi') return buildMulti(question, answer, allowSkip, disabled, preview);
  if (question.type === 'likert')
    return buildLikert(question, answer, allowSkip, disabled, preview);
  if (question.type === 'text') return buildText(question, answer, allowSkip, disabled, preview);
  if (question.type === 'number')
    return buildNumber(question, answer, allowSkip, disabled, preview);
  return buildText(
    {
      ...(question as Extract<QuestionRelease, { type: 'text' }>),
      type: 'text',
    },
    '',
    allowSkip,
    disabled,
    preview
  );
}
