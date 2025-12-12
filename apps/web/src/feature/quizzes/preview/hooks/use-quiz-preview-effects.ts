import { type StreamStatus, useResultStream } from '@aery/ai/ui';
import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import type { Answer, QuestionRelease, QuizReleasePayload } from '@aery/types';
import { toast } from '@aery/ui/components/sonner';
import { useAuth } from '@workos-inc/authkit-react';
import { useAction, useMutation } from 'convex/react';
import { useCallback, useEffect, useRef, useState } from 'react';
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

type UseQuizPreviewEffectsReturn = {
  // Input state for question composer
  inputValue: string;
  setInputValue: (value: string) => void;
  // Retry function for error recovery
  retryStream: () => void;
  // Streaming state (passed directly to ResultsScreen)
  streamStatus: StreamStatus;
  reasoningText: string;
  mdxText: string;
};

export function useQuizPreviewEffects({
  quizId,
  payload,
  questions,
  currentIndex,
  answers,
  phase,
}: UseQuizPreviewEffectsOptions): UseQuizPreviewEffectsReturn {
  // ---------------------------------------------------------------------------
  // External hooks
  // ---------------------------------------------------------------------------

  const { getAccessToken } = useAuth();
  const compileMdxAction = useAction(api.leads.actions.compileMdxForResult);
  const storeSubmission = useMutation(api.runtime.mutations.previewStoreSubmission);
  const generateLeadPreview = useAction(api.runtime.actions.generateLeadScoringPreview);

  // ---------------------------------------------------------------------------
  // Store selectors
  // ---------------------------------------------------------------------------

  const initialize = useQuizPreviewStore(s => s.initialize);
  const setStreamResult = useQuizPreviewStore(s => s.setStreamResult);
  const setSubmissionPreview = useQuizPreviewStore(s => s.setSubmissionPreview);
  const setLeadPreview = useQuizPreviewStore(s => s.setLeadPreview);
  const draftId = useQuizDraftStore(s => s.draftId);

  // ---------------------------------------------------------------------------
  // Local state
  // ---------------------------------------------------------------------------

  const [inputValue, setInputValue] = useState('');

  // ---------------------------------------------------------------------------
  // Normalize answers (convert undefined to null)
  // ---------------------------------------------------------------------------

  // Use ref to avoid recreating array on every render while keeping it fresh
  const normalizedAnswersRef = useRef<Array<Answer | null>>([]);
  normalizedAnswersRef.current = answers.map(a => (a === undefined ? null : a));

  // ---------------------------------------------------------------------------
  // Compile MDX wrapper (injected dependency)
  // ---------------------------------------------------------------------------

  const compileMdx = useCallback(
    async (content: string) => {
      return compileMdxAction({ markdownContent: content });
    },
    [compileMdxAction]
  );

  // ---------------------------------------------------------------------------
  // Callbacks for streaming completion
  // ---------------------------------------------------------------------------

  const handleStreamComplete = useCallback(
    (result: { code: string; reasoningText: string; mdxText: string }) => {
      // Update store with final result code
      setStreamResult({
        code: result.code,
        reasoningText: result.reasoningText,
        rawMdxText: result.mdxText,
      });

      if (!result.mdxText) return;

      // Always populate the UI immediately with a local preview blob,
      // then best-effort "upgrade" it with server-generated preview JSON.
      setSubmissionPreview(
        JSON.stringify({
          quizId,
          draftId,
          source: 'preview',
          answers: normalizedAnswersRef.current,
          markdownResult: result.mdxText.trim(),
        })
      );

      // Record submission + simulate lead scoring (best-effort, in parallel)
      void (async () => {
        try {
          const currentAnswers = normalizedAnswersRef.current;
          const leadPromise = generateLeadPreview({ quizId, answers: currentAnswers });
          const storedPromise = draftId
            ? storeSubmission({
                submission: {
                  flow: 'preview',
                  draftId,
                  answers: currentAnswers,
                  resultMdx: result.mdxText,
                },
              })
            : null;

          const [lead, stored] = await Promise.all([
            leadPromise,
            storedPromise ?? Promise.resolve(null),
          ]);

          if (stored) setSubmissionPreview(stored.submissionPreview);
          setLeadPreview({
            leadScore: lead.leadScore ?? null,
            notes: lead.notes ?? null,
          });
        } catch (error) {
          console.error('Failed to complete preview recording/scoring:', error);
        }
      })();
    },
    [
      setStreamResult,
      storeSubmission,
      generateLeadPreview,
      quizId,
      draftId,
      setSubmissionPreview,
      setLeadPreview,
    ]
  );

  const handleStreamError = useCallback((error: Error) => {
    toast.error('Failed to generate result. Please try again.');
    console.error('Stream error:', error);
  }, []);

  // ---------------------------------------------------------------------------
  // Result streaming hook (shared from @aery/ai/ui)
  // ---------------------------------------------------------------------------

  const base = import.meta.env?.VITE_CONVEX_REQUEST_URL as string | undefined;
  if (!base) throw new Error('VITE_CONVEX_REQUEST_URL is missing. Set it.');

  const {
    status: streamStatus,
    reasoningText,
    mdxText,
    startGeneration,
    reset: resetStream,
    ready: streamReady,
  } = useResultStream({
    baseUrl: base,
    mode: 'preview',
    quizId,
    answers: normalizedAnswersRef.current,
    getAccessToken,
    compileMdx,
    onComplete: handleStreamComplete,
    onError: handleStreamError,
  });

  // ---------------------------------------------------------------------------
  // Initialize store when payload changes
  // ---------------------------------------------------------------------------

  const initializedForRef = useRef<string | null>(null);

  useEffect(() => {
    if (payload && initializedForRef.current !== quizId) {
      initialize(payload);
      initializedForRef.current = quizId;
    }
  }, [payload, quizId, initialize]);

  // ---------------------------------------------------------------------------
  // Start streaming when entering complete phase
  // ---------------------------------------------------------------------------

  const hasStartedRef = useRef(false);

  useEffect(() => {
    if (phase === 'complete' && streamStatus === 'idle' && streamReady && !hasStartedRef.current) {
      hasStartedRef.current = true;
      startGeneration();
    }
  }, [phase, streamStatus, streamReady, startGeneration]);

  // Reset the started flag when phase changes away from complete
  useEffect(() => {
    if (phase !== 'complete') {
      hasStartedRef.current = false;
    }
  }, [phase]);

  // ---------------------------------------------------------------------------
  // Retry function for error recovery
  // ---------------------------------------------------------------------------

  const retryStream = useCallback(() => {
    resetStream();
    hasStartedRef.current = false;
    // Small delay to ensure reset completes before starting
    setTimeout(() => {
      if (phase === 'complete' && streamReady) {
        startGeneration();
      }
    }, 0);
  }, [resetStream, phase, streamReady, startGeneration]);

  // ---------------------------------------------------------------------------
  // Sync input value with current answer
  // ---------------------------------------------------------------------------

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

  // ---------------------------------------------------------------------------
  // Return
  // ---------------------------------------------------------------------------

  return {
    inputValue,
    setInputValue,
    retryStream,
    // Streaming state (passed directly to ResultsScreen)
    streamStatus,
    reasoningText,
    mdxText,
  };
}
