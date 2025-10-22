import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { createDefaultResultsDraft } from '@aery/types';
import { useQuery } from 'convex/react';
import { useEffect } from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';

/**
 * Initialize the draft store from the server payload only.
 * - Assumes the server always returns a valid draft for the quiz.
 * - Compares timestamps to decide whether to rehydrate (server wins if newer).
 * - During quiz creation, always accepts server updates to pick up LLM-generated questions.
 */
export function useHydrateDraft(quizId: Id<'quizzes'>) {
  // Data + store
  const init = useQuizDraftStore(s => s.init);
  const storeQuizId = useQuizDraftStore(s => s.quizId);
  const storeHasDraft = useQuizDraftStore(s => s.draft !== null);
  const storeLastSavedAt = useQuizDraftStore(s => s.lastSavedAt);
  const storeDirty = useQuizDraftStore(s => s.dirty);
  const serverResponse = useQuery(api.quizzes.queries.getDraft, { quizId });
  const creation = useQuery(api.quizzes.queries.getQuizCreationStatus, {
    quizId,
  });

  const isGenerating = creation?.state === 'pending' || creation?.state === 'inProgress';

  useEffect(() => {
    // Wait until server query resolves.
    // undefined == loading, null == resolved and no server data
    if (serverResponse === undefined) return;
    // Assume server always returns a draft. If null, do nothing.
    if (serverResponse === null) return;

    // If we're working on a different quiz, always hydrate
    if (storeQuizId !== quizId) {
      const payload = serverResponse.payload;
      const payloadWithResults =
        payload.results === undefined
          ? { ...payload, results: createDefaultResultsDraft() }
          : payload;

      init({
        quizId,
        draftId: serverResponse.draftId,
        payload: payloadWithResults,
        lastSavedAt: serverResponse.updatedAt,
      });
      return;
    }

    // Same quiz: decide whether to accept server update
    if (!storeHasDraft) {
      // No local draft yet, hydrate immediately
      const payload = serverResponse.payload;
      const payloadWithResults =
        payload.results === undefined
          ? { ...payload, results: createDefaultResultsDraft() }
          : payload;

      init({
        quizId,
        draftId: serverResponse.draftId,
        payload: payloadWithResults,
        lastSavedAt: serverResponse.updatedAt,
      });
      return;
    }

    // We have a local draft. Decide if we should accept the server update.
    // RULE 1: During generation, always accept server updates (LLM is writing)
    if (isGenerating) {
      const payload = serverResponse.payload;
      const payloadWithResults =
        payload.results === undefined
          ? { ...payload, results: createDefaultResultsDraft() }
          : payload;

      init({
        quizId,
        draftId: serverResponse.draftId,
        payload: payloadWithResults,
        lastSavedAt: serverResponse.updatedAt,
      });
      return;
    }

    // RULE 2: If we have unsaved local edits, never clobber them
    if (storeDirty) {
      return;
    }

    // RULE 3: If server has newer data, accept it (e.g., edits from another tab/device)
    if (storeLastSavedAt !== undefined && serverResponse.updatedAt > storeLastSavedAt) {
      const payload = serverResponse.payload;
      const payloadWithResults =
        payload.results === undefined
          ? { ...payload, results: createDefaultResultsDraft() }
          : payload;

      init({
        quizId,
        draftId: serverResponse.draftId,
        payload: payloadWithResults,
        lastSavedAt: serverResponse.updatedAt,
      });
      return;
    }

    // Otherwise, keep local state
  }, [
    quizId,
    serverResponse,
    storeQuizId,
    storeHasDraft,
    isGenerating,
    storeLastSavedAt,
    storeDirty,
    init,
  ]);
}
