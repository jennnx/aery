import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@aery/backend/_generated/api";
import type { Id } from "@aery/backend/_generated/dataModel";
import type { QuizDraftPayload } from "@aery/types";
import {
  useDebounce,
  useLocalStorage,
  useNetworkState,
} from "@uidotdev/usehooks";

type DraftStatus = "idle" | "saving" | "saved" | "error";

type UseQuizDraftReturn = {
  state: QuizDraftPayload | null;
  setState: (patch: Partial<QuizDraftPayload>) => void;
  status: DraftStatus;
  error?: string;
  lastSavedAt?: number;
  lastSavedAtRef: RefObject<number | undefined>;
  dirty: boolean;
  forceSave: () => Promise<boolean>;
  resetToServer: () => Promise<void>;
};

const DEFAULT_DRAFT: QuizDraftPayload = {
  Q: [],
  L: { results: { mode: "ai-predefined" } },
  C: {},
};

const LOCAL_SAVE_MS = 10_000; // per requirement
const SERVER_AUTOSAVE_MS = 30_000; // per requirement
const MAX_BACKOFF_MS = 15_000;

/**
 * useQuizDraft
 *
 * Manages the quiz draft editing lifecycle with resilient autosave.
 *
 * Responsibilities
 * - Initial reconciliation: choose the newer of server vs localStorage snapshot
 * - Debounced local snapshot: persist to localStorage after LOCAL_SAVE_MS idle
 * - Server autosave loop: periodically upsert when dirty; retry with backoff on failure
 *
 * Server model
 * - Persists via Convex `upsertDraft` mutation; safe under concurrent writes
 * - Uses Convex `useQuery(getDraft)` as the canonical source during resets
 *
 * Cleanup
 * - On unmount, flushes the latest in‑memory state to localStorage and clears timers
 *
 * Returns
 * - state: QuizDraftPayload | null
 * - setState(patch): shallow‑merge patch and mark draft dirty
 * - status: "idle" | "saving" | "saved" | "error"
 * - error?: string
 * - lastSavedAt?: number (epoch ms) — React state for rendering (e.g. "Last saved …").
 * - lastSavedAtRef: RefObject<number | undefined> — always reflects the
 *   freshest saved timestamp synchronously. Use this when chaining actions in the
 *   same tick (e.g., `await forceSave(); publishDraft({ expectedUpdatedAt: lastSavedAtRef.current })`)
 *   to avoid reading a stale state value before React re-renders.
 * - dirty: boolean
 * - forceSave(): Promise<boolean> — immediate save attempt
 * - resetToServer(): Promise<void> — restore draft from server
 *
 * Usage
 * ```tsx
 * const { state, setState, status, error, dirty, forceSave, resetToServer } = useQuizDraft(quizId);
 * ```
 */
export function useQuizDraft(quizId: Id<"quizzes">): UseQuizDraftReturn {
  // Backend wiring
  const getDraft = useQuery(api.quizzes.queries.getDraft, { quizId });
  const upsertDraft = useMutation(api.quizzes.mutations.upsertDraft);

  // Local storage snapshot management
  const storageKey = useMemo(() => `aery.draft.${quizId}`, [quizId]);
  const [localSnapshot, setLocalSnapshot] = useLocalStorage<{
    payload: QuizDraftPayload;
    updatedAt: number;
    source: "local" | "server";
  } | null>(storageKey, null);

  // Hook state
  const [state, setStateInternal] = useState<QuizDraftPayload | null>(null);
  const [status, setStatus] = useState<DraftStatus>("idle");
  const [error, setError] = useState<string | undefined>(undefined);
  const [lastSavedAt, setLastSavedAt] = useState<number | undefined>(undefined);
  const lastSavedAtRef = useRef<number | undefined>(undefined);
  const [dirty, setDirty] = useState<boolean>(false);
  const savingRef = useRef<boolean>(false);
  const latestStateRef = useRef<QuizDraftPayload | null>(null);
  const retryAttemptRef = useRef<number>(0);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const localTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef<boolean>(false);

  // Network awareness (optional behavior tuning)
  const network = useNetworkState();

  // Sync ref with state. Needed for cleanup function's local snapshot.
  useEffect(() => {
    latestStateRef.current = state;
  }, [state]);

  // Initialize from server or local storage on mount
  useEffect(() => {
    mountedRef.current = true;
    // Resolve initial payload preference: newer of local vs server
    const serverPayload = getDraft?.payload as QuizDraftPayload | undefined;
    const serverUpdatedAt = getDraft?.updatedAt as number | undefined;

    let initialPayload: QuizDraftPayload = DEFAULT_DRAFT;
    let initialUpdatedAt: number | undefined = undefined;
    let initializedFromLocal = false;

    if (serverPayload && serverUpdatedAt !== undefined) {
      initialPayload = serverPayload;
      initialUpdatedAt = serverUpdatedAt;
    }

    if (localSnapshot) {
      const localIsNewer = localSnapshot.updatedAt > (initialUpdatedAt ?? 0);
      if (localIsNewer) {
        initialPayload = localSnapshot.payload;
        initialUpdatedAt = localSnapshot.updatedAt;
        initializedFromLocal = true;
      }
    }

    setStateInternal(initialPayload);
    setLastSavedAt(serverUpdatedAt);
    lastSavedAtRef.current = serverUpdatedAt;
    setDirty(initializedFromLocal);
    setStatus("idle");

    return () => {
      mountedRef.current = false;
      // Flush local snapshot
      if (latestStateRef.current) {
        setLocalSnapshot({
          payload: latestStateRef.current,
          updatedAt: Date.now(),
          source: "local",
        });
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally clearing the latest timer on unmount
      if (localTimerRef.current) clearTimeout(localTimerRef.current);
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
    // Only run when `getDraft` first resolves or quizId changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizId, getDraft?.updatedAt]);

  // Shallow-merge setter
  const setState = useCallback((patch: Partial<QuizDraftPayload>) => {
    setStateInternal((prev) => {
      const next = { ...(prev ?? DEFAULT_DRAFT), ...patch } as QuizDraftPayload;
      return next;
    });
    setDirty(true);
    setStatus("idle");
    setError(undefined);
  }, []);

  // Debounced local snapshot after state changes
  const debouncedState = useDebounce(state, LOCAL_SAVE_MS);
  useEffect(() => {
    if (!mountedRef.current) return;
    if (!debouncedState) return;
    setLocalSnapshot({
      payload: debouncedState,
      updatedAt: Date.now(),
      source: "local",
    });
  }, [debouncedState, setLocalSnapshot]);

  // Server autosave loop (interval-like using timeouts, aware of in-flight state)
  const scheduleServerAutosave = useCallback(() => {
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(async () => {
      if (!mountedRef.current) return;
      if (savingRef.current) return scheduleServerAutosave();
      if (!state) return scheduleServerAutosave();
      if (!dirty) return scheduleServerAutosave();
      if (network?.online === false) return scheduleServerAutosave();

      savingRef.current = true;
      setStatus("saving");
      setError(undefined);
      try {
        const res = await upsertDraft({ quizId, payload: state });
        if (res && res.ok) {
          setLastSavedAt(res.updatedAt);
          lastSavedAtRef.current = res.updatedAt;
          setDirty(false);
          setStatus("saved");
          setError(undefined);
          retryAttemptRef.current = 0;
          // Record a server-sourced snapshot
          setLocalSnapshot({
            payload: state,
            updatedAt: res.updatedAt,
            source: "server",
          });
        } else if (res && !res.ok) {
          // Validation or other known errors
          const message = res.message ?? res.code ?? "Save failed";
          setStatus("error");
          setError(message);
        } else {
          setStatus("error");
          setError("Unknown save error");
        }
      } catch (e) {
        // Transient/network error
        const attempt = retryAttemptRef.current + 1;
        retryAttemptRef.current = attempt;
        setStatus("error");
        setError(e instanceof Error ? e.message : "Network error");
        const backoff = Math.min(1000 * 2 ** attempt, MAX_BACKOFF_MS);
        if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = setTimeout(
          () => scheduleServerAutosave(),
          backoff,
        );
        savingRef.current = false;
        return;
      }
      savingRef.current = false;
      scheduleServerAutosave();
    }, SERVER_AUTOSAVE_MS);
  }, [dirty, network?.online, quizId, setLocalSnapshot, state, upsertDraft]);

  // Start autosave scheduler when dependencies change
  useEffect(() => {
    scheduleServerAutosave();
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [scheduleServerAutosave]);

  // Force immediate save (used before publish)
  const forceSave = useCallback(async (): Promise<boolean> => {
    if (!state) return false;
    try {
      savingRef.current = true;
      setStatus("saving");
      setError(undefined);
      const res = await upsertDraft({ quizId, payload: state });
      if (res && res.ok) {
        setLastSavedAt(res.updatedAt);
        lastSavedAtRef.current = res.updatedAt;
        setDirty(false);
        setStatus("saved");
        retryAttemptRef.current = 0; // reset backoff on success
        setLocalSnapshot({
          payload: state,
          updatedAt: res.updatedAt,
          source: "server",
        });
        return true;
      }
      if (res && !res.ok) {
        setStatus("error");
        setError(res.message ?? res.code ?? "Save failed");
        return false;
      }
      setStatus("error");
      setError("Unknown save error");
      return false;
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Network error");
      return false;
    } finally {
      savingRef.current = false;
      scheduleServerAutosave();
    }
  }, [quizId, scheduleServerAutosave, setLocalSnapshot, state, upsertDraft]);

  // Reset to canonical server version
  const resetToServer = useCallback(async () => {
    // Rely on current getDraft result (Convex useQuery revalidates automatically)
    const payload =
      (getDraft?.payload as QuizDraftPayload | undefined) ?? DEFAULT_DRAFT;
    setStateInternal(payload);
    setDirty(false);
    setStatus("idle");
    if (getDraft?.updatedAt !== undefined) {
      setLastSavedAt(getDraft.updatedAt);
      lastSavedAtRef.current = getDraft.updatedAt;
    }
    setLocalSnapshot({
      payload,
      updatedAt: getDraft?.updatedAt ?? Date.now(),
      source: "server",
    });
  }, [getDraft?.payload, getDraft?.updatedAt, setLocalSnapshot]);

  return {
    state,
    setState,
    status,
    error,
    lastSavedAt,
    lastSavedAtRef,
    dirty,
    forceSave,
    resetToServer,
  };
}
