import { useEffect, useRef } from 'react';
import type { Id } from '@aery/backend/_generated/dataModel';
import type { QuizDraftPayload } from '@aery/types';
import { useQuizDraftStore, storageKey } from '@/hooks/use-quiz-draft-store';
import { readLocalSnapshot } from '@/hooks/draft-snapshot';
import { createDefaultDraft } from '@/lib/create-default-draft';
import { useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';

/**
 * Initialize the draft store from either localStorage (if fresher) or the server payload.
 * - Compares timestamps to pick the most recent source; records the origin for downstream UX.
 * - Idempotent per mount: guarded by a local ref to avoid HMR flicker.
 * - Writes a local snapshot when hydrating from the server to seed cache.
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
    // Require quizType to create a valid default draft. If server/local absent,
    // fall back to a safe explicit default (assessment-benchmark).
    const DEFAULT_DRAFT: QuizDraftPayload = createDefaultDraft({
      quizType: 'assessment-benchmark',
    });

    const local = readLocalSnapshot(storageKey(quizId));

    const serverUpdatedAt = serverResponse?.updatedAt ?? 0;
    const localIsNewer = (local?.updatedAt ?? 0) > serverUpdatedAt;

    let source: 'local' | 'server' | null = null;

    if (localIsNewer && local?.payload) {
      source = 'local';
    } else if (serverResponse?.payload) {
      source = 'server';
    } else {
      source = null;
    }

    let chosen: QuizDraftPayload;
    switch (source) {
      case 'local':
        chosen = local!.payload;
        break;
      case 'server':
        chosen = serverResponse!.payload;
        break;
      default:
        chosen = DEFAULT_DRAFT;
    }

    init({
      quizId,
      payload: chosen,
      lastSavedAt:
        source === 'local'
          ? local!.updatedAt
          : source === 'server'
            ? serverResponse!.updatedAt
            : new Date().getTime(),
      hydratedFrom: source,
    });
    hydratedForQuizIdRef.current = quizId;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizId, serverResponse, storeQuizId, storeHasDraft]);
}
