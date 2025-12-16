import { buildQuestionRenderModel } from '@aery/quiz-ui/models/question-render-model';
import type { Answer, MultiAnswer, QuestionRelease } from '@aery/types';
import { isQuestionSkippable, NumberInputSchema, validateAnswerForQuestion } from '@aery/types';
import type { ChatOption } from '@aery/ui/components/chat-options';
import { useCallback, useEffect, useMemo, useState } from 'react';

type UseRuntimeQuizHandlersOptions = {
  payload: { Q: Array<QuestionRelease> } | null;
  currentIndex: number;
  answers: Array<Answer | null>;
  setAnswer: (index: number, answer: Answer | null) => void;
  next: () => void;
  maybeCreateSession: () => void;
};

export function useRuntimeQuizHandlers({
  payload,
  currentIndex,
  answers,
  setAnswer,
  next,
  maybeCreateSession,
}: UseRuntimeQuizHandlersOptions) {
  const [inputRaw, setInputRaw] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Clear validation error when input changes
  const handleInputChange = useCallback((value: string) => {
    setInputRaw(value);
    setValidationError(null);
  }, []);

  const q = payload?.Q[currentIndex] ?? null;
  const allowSkip = q ? isQuestionSkippable(q) : false;

  const model = useMemo(() => {
    if (!q) return null;
    return buildQuestionRenderModel({
      question: q,
      answer: answers[currentIndex],
      allowSkip,
      disabled: false,
    });
  }, [q, answers, currentIndex, allowSkip]);

  // Sync input value with current answer and clear errors on question change
  useEffect(() => {
    setValidationError(null);
    if (!q) return;
    const existing = answers[currentIndex];
    if (existing === null || existing === undefined) {
      setInputRaw('');
      return;
    }
    if (q.type === 'text' || q.type === 'likert' || q.type === 'number') {
      setInputRaw(String(existing));
      return;
    }
    if (
      q.type === 'single' &&
      typeof existing === 'object' &&
      !Array.isArray(existing) &&
      existing.source === 'custom'
    ) {
      setInputRaw(existing.text);
      return;
    }
    setInputRaw('');
  }, [q, answers, currentIndex]);

  const advance = useCallback(
    (nextAnswer: Answer | null) => {
      setAnswer(currentIndex, nextAnswer);
      next();
      setInputRaw('');
    },
    [setAnswer, next, currentIndex]
  );

  const onPick = useCallback(
    (opt: ChatOption) => {
      if (!q || q.type !== 'single') return;
      setValidationError(null);
      maybeCreateSession();
      advance({ source: 'option', optionId: opt.id });
    },
    [advance, q, maybeCreateSession]
  );

  const onToggle = useCallback(
    (opt: ChatOption) => {
      if (!q || q.type !== 'multi') return;
      setValidationError(null);
      const current = answers[currentIndex];
      const selectedArr: MultiAnswer = Array.isArray(current) ? [...current] : [];
      const exists = selectedArr.some(e => e.source === 'option' && e.optionId === opt.id);
      const nextArr: MultiAnswer = exists
        ? (selectedArr.filter(
            (e: { source: string; optionId?: string }) =>
              !(e.source === 'option' && e.optionId === opt.id)
          ) as MultiAnswer)
        : [...selectedArr, { source: 'option' as const, optionId: opt.id }];
      setAnswer(currentIndex, nextArr.length === 0 ? null : nextArr);
    },
    [currentIndex, q, answers, setAnswer]
  );

  const onSubmit = useCallback(
    (directValue?: string) => {
      if (!q) return;

      if (q.type === 'single') {
        const trimmed = inputRaw.trim();
        if (!q.allowCustomInput || trimmed.length === 0) return;
        const validation = validateAnswerForQuestion(q, {
          source: 'custom',
          text: trimmed,
        });
        if (!validation.valid) {
          setValidationError(validation.error ?? 'Invalid answer');
          return;
        }
        maybeCreateSession();
        advance(validation.normalized);
        return;
      }

      if (q.type === 'text') {
        const value = inputRaw.trim();
        if (value.length === 0) {
          if (allowSkip) advance(null);
          return;
        }
        const result = validateAnswerForQuestion(q, value);
        if (!result.valid) {
          setValidationError(result.error ?? 'Invalid answer');
          return;
        }
        maybeCreateSession();
        advance(result.normalized);
        return;
      }

      if (q.type === 'number' || q.type === 'likert') {
        // Use directValue if provided (from click/keyboard), otherwise use inputRaw (from typing)
        const valueToUse =
          directValue !== undefined && typeof directValue === 'string' ? directValue : inputRaw;
        if (valueToUse.trim() === '') {
          if (allowSkip) advance(null);
          return;
        }
        const parsed = NumberInputSchema.safeParse(valueToUse);
        if (!parsed.success) {
          setValidationError('Please enter a valid number');
          return;
        }
        const value = parsed.data;
        if (!(typeof value === 'number' && Number.isFinite(value))) {
          setValidationError('Please enter a valid number');
          return;
        }
        const result = validateAnswerForQuestion(q, value);
        if (!result.valid) {
          setValidationError(result.error ?? 'Invalid answer');
          return;
        }
        maybeCreateSession();
        advance(result.normalized);
        return;
      }

      if (q.type === 'multi') {
        const currentValue = answers[currentIndex];
        const selected = currentValue === undefined ? null : currentValue;
        const base: Answer | null = Array.isArray(selected)
          ? (selected.slice() as MultiAnswer)
          : null;
        const trimmed = inputRaw.trim();
        const augmented = (() => {
          if (!q.allowCustomInput) return base;
          if (trimmed.length === 0) return base;
          const arr = Array.isArray(base) ? base.slice() : [];
          arr.push({ source: 'custom', text: trimmed });
          return arr as Answer;
        })();

        if (q.allowCustomInput && trimmed.length > 0) {
          const withCustom = validateAnswerForQuestion(q, augmented);
          if (!withCustom.valid) {
            setValidationError(withCustom.error ?? 'Invalid answer');
            return;
          }
          maybeCreateSession();
          advance(withCustom.normalized);
          return;
        }

        const validation = validateAnswerForQuestion(q, selected);
        if (!validation.valid) {
          setValidationError(validation.error ?? 'Invalid answer');
          return;
        }
        maybeCreateSession();
        advance(validation.normalized);
      }
    },
    [q, inputRaw, allowSkip, advance, answers, currentIndex, maybeCreateSession]
  );

  const onSkip = useCallback(() => {
    if (!(q && allowSkip)) return;
    advance(null);
  }, [q, allowSkip, advance]);

  return {
    question: q,
    allowSkip,
    model,
    inputValue: inputRaw,
    setInputValue: handleInputChange,
    validationError,
    onPick,
    onToggle,
    onSubmit,
    onSkip,
  };
}
