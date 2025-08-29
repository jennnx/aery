import { useEffect, useRef } from "react";
import { useDebounce } from "@uidotdev/usehooks";
import { useQuizDraftStore, storageKey } from "@/hooks/use-quiz-draft-store";
import { writeLocalSnapshot } from "@/hooks/draft-snapshot";

const LOCAL_SAVE_DEBOUNCE_MS = 3000;
const CLOUD_SAVE_DELAY_MS = 10000;

/**
 * Debounced persistence for the quiz draft.
 * - Debounces local snapshot writes (3s) to avoid excessive I/O while typing.
 * - After a local save, schedules a delayed cloud sync (10s); subsequent edits reset the delay.
 * - UI reflects only local status (Saving → Saved). Cloud errors are intentionally silent.
 * - Uses useDebounce on a small watched object to keep the effect simple and resilient to ref changes.
 */
export function useQuizPersistence() {
  const draft = useQuizDraftStore((s) => s.draft);
  const dirty = useQuizDraftStore((s) => s.dirty);
  const quizId = useQuizDraftStore((s) => s.quizId);
  const setState = useQuizDraftStore.setState;

  const cloudTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveLocalSnapshot = () => {
    const st = useQuizDraftStore.getState();
    if (!st.quizId || !st.draft) return;
    setState({ status: "saving" });
    try {
      const now = Date.now();
      writeLocalSnapshot(storageKey(st.quizId), st.draft, now, "local");
      setState({ status: "saved", dirty: false, lastSavedAt: now });

      // Clear existing cloud timer
      if (cloudTimerRef.current) {
        clearTimeout(cloudTimerRef.current);
      }

      // Set new cloud timer
      cloudTimerRef.current = setTimeout(() => {
        // Ensure we call a fresh saver from the store in case of stale closure
        useQuizDraftStore.getState().forceSave();
      }, CLOUD_SAVE_DELAY_MS);
    } catch (e) {
      console.debug("Local save failed", e);
      setState({ status: "error", error: "Local save failed" });
    }
  };

  const debounced = useDebounce(
    { draft, dirty, quizId },
    LOCAL_SAVE_DEBOUNCE_MS,
  );

  useEffect(() => {
    const { dirty, draft, quizId } = debounced;
    if (!dirty || !draft || !quizId) return;
    saveLocalSnapshot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  useEffect(() => {
    return () => {
      if (cloudTimerRef.current) {
        clearTimeout(cloudTimerRef.current);
      }
    };
  }, []);
}
