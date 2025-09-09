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

export function buildQuestionRenderModel(args: {
  question: Question;
  answer: unknown;
  allowSkip: boolean;
  disabled?: boolean;
}): QuestionRenderModel {
  const { question, answer, allowSkip, disabled } = args;
  const prompt = question.prompt ?? 'Untitled question';
  const hint = question.hintText ?? undefined;

  if (question.type === 'single') {
    const options = (question.options ?? []).map(o => ({
      id: o.id,
      label: o.label,
      selected: typeof answer === 'string' ? answer === o.id : false,
    }));
    return {
      kind: 'single',
      prompt,
      hint,
      options,
      canSubmit: true,
      canSkip: allowSkip,
      disabled: Boolean(disabled),
    };
  }

  if (question.type === 'multi') {
    const selected = new Set(
      Array.isArray(answer) ? (answer as Array<string>) : []
    );
    const options = (question.options ?? []).map(o => ({
      id: o.id,
      label: o.label,
      selected: selected.has(o.id),
    }));
    const canSubmit = selected.size > 0 || allowSkip;
    return {
      kind: 'multi',
      prompt,
      hint,
      options,
      canSubmit,
      canSkip: allowSkip,
      disabled: Boolean(disabled),
    };
  }

  if (question.type === 'likert') {
    const min = question.validation?.min ?? 1;
    const max = question.validation?.max ?? 5;
    return {
      kind: 'likert',
      prompt,
      hint,
      options: buildLikertOptions(min, max),
      canSubmit: true,
      canSkip: allowSkip,
      disabled: Boolean(disabled),
    };
  }

  if (question.type === 'text') {
    const value = typeof answer === 'string' ? answer : '';
    return {
      kind: 'text',
      prompt,
      hint,
      input: { value, placeholder: question.placeholder ?? 'Type your answer' },
      canSubmit: value.trim().length > 0 || allowSkip,
      canSkip: allowSkip,
      disabled: Boolean(disabled),
    };
  }

  if (question.type === 'number') {
    const value =
      typeof answer === 'number' || typeof answer === 'string'
        ? String(answer)
        : '';
    return {
      kind: 'number',
      prompt,
      hint,
      input: { value, placeholder: question.placeholder ?? 'Type your answer' },
      canSubmit: value.trim().length > 0 || allowSkip,
      canSkip: allowSkip,
      disabled: Boolean(disabled),
    };
  }

  // Fallback to text shape
  return {
    kind: 'text',
    prompt,
    hint,
    input: {
      value: '',
      placeholder: 'Type your answer',
    },
    canSubmit: allowSkip,
    canSkip: allowSkip,
    disabled: Boolean(disabled),
  };
}
