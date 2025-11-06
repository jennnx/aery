import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import type { Answer, QuestionRelease, QuizReleasePayload } from '@aery/types';
import { toast } from '@aery/ui/components/sonner';
import { useAction, useMutation } from 'convex/react';
import { useEffect, useMemo, useState } from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import {
  type PreviewPhase,
  useQuizPreviewStore,
} from '@/feature/quizzes/editor/hooks/use-quiz-preview-store';

type UseQuizPreviewEffectsOptions = {
  quizId: Id<'quizzes'>;
  payload: QuizReleasePayload | null;
  questions: Array<QuestionRelease>;
  currentIndex: number;
  answers: Array<Answer | null | undefined>;
  phase: PreviewPhase;
};

export function useQuizPreviewEffects({
  quizId,
  payload,
  questions,
  currentIndex,
  answers,
  phase,
}: UseQuizPreviewEffectsOptions) {
  const initialize = useQuizPreviewStore(s => s.initialize);
  const generateAndRecordResult = useQuizPreviewStore(s => s.generateAndRecordResult);
  const resultCode = useQuizPreviewStore(s => s.resultCode);
  const isGeneratingResult = useQuizPreviewStore(s => s.isGeneratingResult);
  const draftId = useQuizDraftStore(s => s.draftId);

  const generateResultPreview = useAction(api.runtime.actions.generateQuizResultPreview);
  const storeSubmission = useMutation(api.runtime.mutations.previewStoreSubmission);

  const [inputValue, setInputValue] = useState('');

  // Initialize store when payload changes
  const initializedFor = useMemo(() => ({ current: null as string | null }), []);

  useEffect(() => {
    if (payload && initializedFor.current !== quizId) {
      initialize(payload);
      initializedFor.current = quizId;
    }
  }, [payload, quizId, initialize, initializedFor]);

  // Generate quiz result and record submission when entering complete phase
  useEffect(() => {
    if (phase === 'complete' && !resultCode && !isGeneratingResult && quizId && draftId) {
      generateAndRecordResult({
        quizId,
        draftId,
        generateResultPreview,
        storeSubmission,
      }).catch(_error => {
        toast.error('Failed to generate result. Please try again.');
      });
    }
  }, [
    phase,
    resultCode,
    isGeneratingResult,
    quizId,
    draftId,
    generateAndRecordResult,
    generateResultPreview,
    storeSubmission,
  ]);

  // Sync input value with current answer
  useEffect(() => {
    const q = questions[currentIndex];
    if (!q) return;
    const existing = answers[currentIndex];
    if (existing === null || existing === undefined) {
      setInputValue('');
      return;
    }
    if (q.type === 'likert' || q.type === 'number') {
      setInputValue(String(existing));
      return;
    }
    if (q.type === 'text') {
      setInputValue(String(existing));
      return;
    }
    if (
      q.type === 'single' &&
      typeof existing === 'object' &&
      existing !== null &&
      !Array.isArray(existing) &&
      'source' in existing &&
      existing.source === 'custom'
    ) {
      setInputValue('text' in existing ? String(existing.text) : '');
      return;
    }
    setInputValue('');
  }, [questions, currentIndex, answers]);

  return {
    inputValue,
    setInputValue,
  };
}
