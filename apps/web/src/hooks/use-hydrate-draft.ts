import { useEffect, useRef } from 'react';
import type { Id } from '@aery/backend/_generated/dataModel';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { createDefaultResultsDraft } from '@aery/types';

/**
 * Initialize the draft store from the server payload only.
 * - Assumes the server always returns a valid draft for the quiz.
 * - Idempotent per mount: guarded by a local ref to avoid HMR flicker.
 */
export function useHydrateDraft(quizId: Id<'quizzes'>) {
  // Data + store
  const init = useQuizDraftStore(s => s.init);
  const storeQuizId = useQuizDraftStore(s => s.quizId);
  const storeHasDraft = useQuizDraftStore(s => s.draft !== null);
  const hydratedForQuizIdRef = useRef<Id<'quizzes'> | null>(null);
  const serverResponse = useQuery(api.quizzes.queries.getDraft, { quizId });

  useEffect(() => {
    // If the store already holds this quiz with a draft, don't rehydrate (avoid clobbering edits).
    if (storeQuizId === quizId && storeHasDraft) {
      hydratedForQuizIdRef.current = quizId;
      return;
    }

    // Per-mount idempotence: don't hydrate twice for the same quizId within this component's lifecycle.
    if (hydratedForQuizIdRef.current === quizId) {
      return;
    }

    // Wait until server query resolves.
    // undefined == loading, null == resolved and no server data
    if (serverResponse === undefined) return;
    // Assume server always returns a draft. If null, do nothing.
    if (serverResponse === null) return;

    const payload = serverResponse.payload;
    const payloadWithResults =
      payload.results === undefined
        ? { ...payload, results: createDefaultResultsDraft() }
        : payload;

    init({
      quizId,
      payload: payloadWithResults,
      lastSavedAt: serverResponse.updatedAt,
    });
    hydratedForQuizIdRef.current = quizId;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizId, serverResponse, storeQuizId, storeHasDraft]);
}
