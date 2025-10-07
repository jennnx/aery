import { useEffect } from 'react';
import { useDebounce } from '@uidotdev/usehooks';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';

const CLOUD_SAVE_DEBOUNCE_MS = 3000;

/**
 * Debounced cloud persistence for the quiz draft.
 * - Debounces 3s then saves to server via store.forceSave().
 * - UI reflects cloud status only.
 * - Uses useDebounce on a small watched object to keep the effect simple and resilient to ref changes.
 */
export function useQuizPersistence() {
  const draft = useQuizDraftStore(s => s.draft);
  const dirty = useQuizDraftStore(s => s.dirty);
  const quizId = useQuizDraftStore(s => s.quizId);
  const forceSave = useQuizDraftStore(s => s.forceSave);

  const debounced = useDebounce(
    { draft, dirty, quizId },
    CLOUD_SAVE_DEBOUNCE_MS
  );

  useEffect(() => {
    const { dirty, draft, quizId } = debounced;
    if (!dirty || !draft || !quizId) return;
    void forceSave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  useEffect(() => {
    const flushIfDirty = () => {
      const { dirty, draft, quizId } = useQuizDraftStore.getState();
      if (dirty && draft && quizId) {
        // Best-effort: rely on store to use keepalive/short timeout internally if supported.
        void forceSave();
      }
    };

    const onPageHide = () => flushIfDirty();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushIfDirty();
    };

    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [forceSave]);
}
