import type { Question } from '@aery/types';

export type QuestionRenderKind =
  | 'single'
  | 'multi'
  | 'likert'
  | 'text'
  | 'number';

export type QuestionRenderModel = {
  kind: QuestionRenderKind;
  prompt: string;
  hint?: string;
  options?: Array<{ id: string; label: string; selected?: boolean }>;
  input?: { value: string; placeholder?: string };
  canSubmit: boolean;
  canSkip: boolean;
  disabled?: boolean;
  allowTyping?: boolean;
};

export function buildLikertOptions(
  min: number,
  max: number
): Array<{ id: string; label: string }> {
  const options: Array<{ id: string; label: string }> = [];
  for (let n = min; n <= max; n += 1) {
    const id = String(n);
    options.push({ id, label: id });
  }
  return options;
}

function buildBase(prompt: string, hint: string | undefined) {
  return { prompt, hint };
}

function buildSingle(
  question: Extract<Question, { type: 'single' }>,
  answer: unknown,
  allowSkip: boolean,
  disabled: boolean | undefined
): QuestionRenderModel {
  const optionIds = new Set((question.options ?? []).map(o => o.id));
  let valueStr = '';
  let selectedOptionId: string | null = null;
  if (
    answer &&
    typeof answer === 'object' &&
    'source' in (answer as Record<string, unknown>)
  ) {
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
  const input = allowCustomInput
    ? {
        value: selectedOptionId === null ? valueStr : '',
        placeholder: 'Type your answer',
      }
    : { value: '', placeholder: '' };
  return {
    kind: 'single',
    ...buildBase(question.prompt ?? 'Untitled question', question.hintText),
    options,
    input,
    canSubmit: hasSelection || allowSkip,
    canSkip: allowSkip,
    disabled: Boolean(disabled),
    allowTyping: allowCustomInput && !disabled,
  };
}

function buildMulti(
  question: Extract<Question, { type: 'multi' }>,
  answer: unknown,
  allowSkip: boolean,
  disabled: boolean | undefined
): QuestionRenderModel {
  const selected = new Set<string>();
  let hasCustom = false;
  if (Array.isArray(answer)) {
    for (const v of answer as Array<unknown>) {
      if (
        v &&
        typeof v === 'object' &&
        'source' in (v as Record<string, unknown>)
      ) {
        const entry = v as {
          source: 'option' | 'custom';
          optionId?: string;
          text?: string;
        };
        if (entry.source === 'option' && entry.optionId) {
          selected.add(entry.optionId);
        } else if (
          entry.source === 'custom' &&
          typeof entry.text === 'string'
        ) {
          if (entry.text.trim().length > 0) hasCustom = true;
        }
      }
    }
  }
  const options = (question.options ?? []).map(o => ({
    id: o.id,
    label: o.label,
    selected: selected.has(o.id),
  }));
  const allowCustomInput = Boolean(question.allowCustomInput);
  const canSubmit =
    selected.size > 0 || (allowCustomInput && hasCustom) || allowSkip;
  const input = allowCustomInput
    ? { value: '', placeholder: 'Type your answer' }
    : { value: '', placeholder: 'Type your answer' };
  return {
    kind: 'multi',
    ...buildBase(question.prompt ?? 'Untitled question', question.hintText),
    options,
    input,
    canSubmit,
    canSkip: allowSkip,
    disabled: Boolean(disabled),
    allowTyping: allowCustomInput && !disabled,
  };
}

function buildLikert(
  question: Extract<Question, { type: 'likert' }>,
  answer: unknown,
  allowSkip: boolean,
  disabled: boolean | undefined
): QuestionRenderModel {
  const min = question.validation?.min ?? 1;
  const max = question.validation?.max ?? 5;
  // Determine selected option from current answer when valid
  let selectedId: string | null = null;
  if (typeof answer === 'number' && Number.isInteger(answer)) {
    if (answer >= min && answer <= max) {
      selectedId = String(answer);
    }
  }
  const options = buildLikertOptions(min, max).map(o => ({
    id: o.id,
    label: o.label,
    selected: selectedId === o.id,
  }));
  const canSubmit = selectedId !== null || allowSkip;
  return {
    kind: 'likert',
    ...buildBase(question.prompt ?? 'Untitled question', question.hintText),
    options,
    input: { value: '', placeholder: 'Type your answer' },
    canSubmit,
    canSkip: allowSkip,
    disabled: Boolean(disabled),
    allowTyping: false,
  };
}

function buildText(
  question: Extract<Question, { type: 'text' }>,
  answer: unknown,
  allowSkip: boolean,
  disabled: boolean | undefined
): QuestionRenderModel {
  const value = typeof answer === 'string' ? answer : '';
  return {
    kind: 'text',
    ...buildBase(question.prompt ?? 'Untitled question', question.hintText),
    input: { value, placeholder: question.placeholder ?? 'Type your answer' },
    canSubmit: value.trim().length > 0 || allowSkip,
    canSkip: allowSkip,
    disabled: Boolean(disabled),
    allowTyping: !disabled,
  };
}

function buildNumber(
  question: Extract<Question, { type: 'number' }>,
  answer: unknown,
  allowSkip: boolean,
  disabled: boolean | undefined
): QuestionRenderModel {
  const value =
    typeof answer === 'number' || typeof answer === 'string'
      ? String(answer)
      : '';
  return {
    kind: 'number',
    ...buildBase(question.prompt ?? 'Untitled question', question.hintText),
    input: { value, placeholder: question.placeholder ?? 'Type your answer' },
    canSubmit: value.trim().length > 0 || allowSkip,
    canSkip: allowSkip,
    disabled: Boolean(disabled),
    allowTyping: !disabled,
  };
}

export function buildQuestionRenderModel(args: {
  question: Question;
  answer: unknown;
  allowSkip: boolean;
  disabled?: boolean;
}): QuestionRenderModel {
  const { question, answer, allowSkip, disabled } = args;
  if (question.type === 'single')
    return buildSingle(question, answer, allowSkip, disabled);
  if (question.type === 'multi')
    return buildMulti(question, answer, allowSkip, disabled);
  if (question.type === 'likert')
    return buildLikert(question, answer, allowSkip, disabled);
  if (question.type === 'text')
    return buildText(question, answer, allowSkip, disabled);
  if (question.type === 'number')
    return buildNumber(question, answer, allowSkip, disabled);
  return buildText(
    {
      ...(question as Extract<Question, { type: 'text' }>),
      type: 'text',
    },
    '',
    allowSkip,
    disabled
  );
}
