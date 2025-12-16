import { buildQuestionRenderModel } from '@aery/quiz-ui/models/question-render-model';
import type { Answer, MultiAnswer, QuestionRelease } from '@aery/types';
import { isQuestionSkippable, NumberInputSchema, validateAnswerForQuestion } from '@aery/types';
import type { ChatOption } from '@aery/ui/components/chat-options';
import { useCallback, useMemo, useState } from 'react';
import {
  type PreviewPhase,
  useQuizPreviewStore,
} from '@/feature/quizzes/editor/hooks/use-quiz-preview-store';

type UseQuizPreviewHandlersOptions = {
  questions: Array<QuestionRelease>;
  currentIndex: number;
  answers: Array<Answer | null | undefined>;
  inputValue: string;
  setInputValue: (value: string) => void;
  phase: PreviewPhase;
};

export function useQuizPreviewHandlers({
  questions,
  currentIndex,
  answers,
  inputValue,
  setInputValue,
  phase,
}: UseQuizPreviewHandlersOptions) {
  const setAnswer = useQuizPreviewStore(s => s.setAnswer);
  const next = useQuizPreviewStore(s => s.next);
  const [validationError, setValidationError] = useState<string | null>(null);

  const clearValidationError = useCallback(() => setValidationError(null), []);

  const question = questions[currentIndex] ?? null;
  const allowSkip = question ? isQuestionSkippable(question) : false;

  const model = useMemo(() => {
    if (!question) return null;
    return buildQuestionRenderModel({
      question,
      answer: answers[currentIndex],
      allowSkip,
      disabled: phase === 'complete',
    });
  }, [question, answers, currentIndex, allowSkip, phase]);

  const advance = useCallback(
    (_q: QuestionRelease, nextAnswer: Answer | null) => {
      setAnswer(currentIndex, nextAnswer);
      next();
      setInputValue('');
    },
    [setAnswer, next, currentIndex, setInputValue]
  );

  const onPick = useCallback(
    (opt: ChatOption) => {
      const q = question;
      if (!q || q.type !== 'single') return;
      setValidationError(null);
      const answer: Answer = { source: 'option', optionId: opt.id };
      advance(q, answer);
    },
    [advance, question]
  );

  const onToggle = useCallback(
    (opt: ChatOption) => {
      const q = question;
      if (!q || q.type !== 'multi') return;
      setValidationError(null);
      const current = Array.isArray(answers[currentIndex])
        ? ([...answers[currentIndex]] as MultiAnswer)
        : [];
      const idx = current.findIndex(
        entry => entry.source === 'option' && entry.optionId === opt.id
      );
      if (idx >= 0) {
        current.splice(idx, 1);
      } else {
        current.push({ source: 'option', optionId: opt.id });
      }
      setAnswer(currentIndex, current.length === 0 ? null : current);
    },
    [currentIndex, question, answers, setAnswer]
  );

  const onSubmit = useCallback(
    (directValue?: string) => {
      const q = question;
      if (!q) return;

      if (q.type === 'single') {
        const trimmed = inputValue.trim();
        if (!q.allowCustomInput || trimmed.length === 0) return;
        const validation = validateAnswerForQuestion(q, {
          source: 'custom',
          text: trimmed,
        });
        if (!validation.valid) {
          setValidationError(validation.error ?? 'Invalid answer');
          return;
        }
        advance(q, validation.normalized);
        return;
      }

      if (q.type === 'multi') {
        const selectedRaw = answers[currentIndex];
        const selected = selectedRaw === undefined ? null : selectedRaw;
        const base: Answer | null = Array.isArray(selected)
          ? (selected.slice() as MultiAnswer)
          : null;
        const augmented = (() => {
          if (!q.allowCustomInput) return base;
          const trimmed = inputValue.trim();
          if (trimmed.length === 0) return base;
          const arr = Array.isArray(base) ? base.slice() : [];
          arr.push({ source: 'custom', text: trimmed });
          return arr as Answer;
        })();

        if (q.allowCustomInput && inputValue.trim().length > 0) {
          const withCustom = validateAnswerForQuestion(q, augmented);
          if (!withCustom.valid) {
            setValidationError(withCustom.error ?? 'Invalid answer');
            return;
          }
          advance(q, withCustom.normalized);
          return;
        }

        const normalized = validateAnswerForQuestion(q, selected);
        if (!normalized.valid) {
          setValidationError(normalized.error ?? 'Invalid answer');
          return;
        }
        advance(q, normalized.normalized);
        return;
      }

      if (q.type === 'likert' || q.type === 'number') {
        // Use directValue if provided (from click/keyboard), otherwise use inputValue (from typing)
        const valueToUse =
          directValue !== undefined && typeof directValue === 'string' ? directValue : inputValue;
        const trimmed = valueToUse?.trim();
        if (trimmed.length === 0) {
          if (allowSkip) advance(q, null);
          return;
        }
        const parsed = NumberInputSchema.safeParse(trimmed);
        if (!parsed.success) {
          setValidationError('Please enter a valid number');
          return;
        }
        const numeric = Number(parsed.data);
        if (!Number.isFinite(numeric)) {
          setValidationError('Please enter a valid number');
          return;
        }
        const normalized = validateAnswerForQuestion(q, numeric);
        if (!normalized.valid) {
          setValidationError(normalized.error ?? 'Invalid answer');
          return;
        }
        advance(q, normalized.normalized);
        return;
      }

      if (q.type === 'text') {
        const trimmed = inputValue.trim();
        if (trimmed.length === 0) {
          if (allowSkip) advance(q, null);
          return;
        }
        const normalized = validateAnswerForQuestion(q, trimmed);
        if (!normalized.valid) {
          setValidationError(normalized.error ?? 'Invalid answer');
          return;
        }
        advance(q, normalized.normalized);
      }
    },
    [question, inputValue, answers, currentIndex, advance, allowSkip]
  );

  const onSkip = useCallback(() => {
    const q = question;
    if (!q) return;
    if (!allowSkip) return;
    advance(q, null);
  }, [question, allowSkip, advance]);

  return {
    question,
    allowSkip,
    model,
    validationError,
    clearValidationError,
    onPick,
    onToggle,
    onSubmit,
    onSkip,
  };
}
