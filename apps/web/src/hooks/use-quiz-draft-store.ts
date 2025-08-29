import { create } from "zustand";
import { useMemo } from "react";
import { writeLocalSnapshot } from "@/hooks/draft-snapshot";
import type { Id } from "@aery/backend/_generated/dataModel";
import type { QuizDraftPayload } from "@aery/types";
import type { Question } from "@aery/types";
import { useCanvasStore } from "@/hooks/use-canvas-store";

export type DraftStatus = "idle" | "saving" | "saved" | "error";

export type DraftStoreState = {
  quizId: Id<"quizzes"> | null;
  draft: QuizDraftPayload | null;
  status: DraftStatus;
  error?: string;
  dirty: boolean;
  lastSavedAt?: number;
};

type SaveOk = { ok: true; updatedAt: number };
type SaveErr = { ok: false; code?: string; message?: string };
type SaveFn = (args: {
  quizId: Id<"quizzes">;
  payload: QuizDraftPayload;
}) => Promise<SaveOk | SaveErr>;

let registeredSaveFn: SaveFn | null = null;

export function storageKey(quizId: Id<"quizzes">): string {
  return `aery.draft.${quizId}`;
}

type DraftStoreActions = {
  init: (args: {
    quizId: Id<"quizzes">;
    payload: QuizDraftPayload;
    lastSavedAt?: number;
    hydratedFrom?: "server" | "local" | null;
  }) => void;
  setStatePatch: (patch: Partial<QuizDraftPayload>) => void;
  registerSaver: (fn: SaveFn) => void;
  forceSave: () => Promise<
    { success: true; updatedAt: number } | { success: false; error: SaveErr }
  >;
  resetToServer: (payload: QuizDraftPayload, updatedAt?: number) => void;
  // Question lifecycle
  addQuestion: (
    kind: "single" | "multi" | "likert" | "shortText",
  ) => string | null;
  updatePrompt: (questionId: string, prompt: string) => void;
  setOptional: (questionId: string, optional: boolean) => void;
  convertQuestionType: (
    questionId: string,
    target: "multiple-choice" | "short-text" | "number" | "likert",
  ) => void;
  setMultiple: (questionId: string, enable: boolean) => void;
  addOption: (questionId: string, label?: string) => void;
  removeOption: (questionId: string, index: number) => void;
  updateOptionLabel: (questionId: string, index: number, label: string) => void;
  setAllowNullIfOptional: (questionId: string, allow: boolean) => void;
  setMinSelections: (questionId: string, value: number) => void;
  setMaxSelections: (questionId: string, value: number) => void;
  setLikertMin: (questionId: string, value: number) => void;
  setLikertMax: (questionId: string, value: number) => void;
  setShortTextSubtype: (questionId: string, subtype: "text" | "number") => void;
  setTextMinLength: (questionId: string, value: number) => void;
  setTextMaxLength: (questionId: string, value: number) => void;
  setTextPattern: (questionId: string, pattern: string | undefined) => void;
  setNumberMinValue: (questionId: string, value: number | undefined) => void;
  setNumberMaxValue: (questionId: string, value: number | undefined) => void;
  setNumberInteger: (questionId: string, integer: boolean) => void;
  // Lead gate config
  setLeadGateEnabled: (enabled: boolean) => void;
  setLeadGateRequired: (required: boolean) => void;
  setLeadGateFields: (fields: Array<"email" | "name" | "phone">) => void;
  setLeadGateShowBeforeIndex: (index: number | null) => void;
  setLeadGateMarketingConsentRequired: (required: boolean) => void;
  setLeadGateMarketingConsentLabel: (label: string) => void;
  setLeadGatePrivacyLink: (url: string | undefined) => void;
};

type DraftStore = DraftStoreState & DraftStoreActions;

function generateQuestionId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function createDefaultQuestion(
  kind: "single" | "multi" | "likert" | "shortText",
  id: string,
): Question {
  const base = {
    id,
    prompt: "New question",
    required: true,
  } as const;

  if (kind === "single") {
    return {
      ...base,
      type: "single",
      validation: { allowNullIfOptional: false },
      options: [
        { id: `${id}-a`, label: "Option A" },
        { id: `${id}-b`, label: "Option B" },
      ],
    } as unknown as Question;
  }

  if (kind === "multi") {
    return {
      ...base,
      type: "multi",
      validation: { minSelections: 0, maxSelections: 2 },
      options: [
        { id: `${id}-1`, label: "Option 1" },
        { id: `${id}-2`, label: "Option 2" },
      ],
    } as unknown as Question;
  }

  if (kind === "likert") {
    return {
      ...base,
      type: "likert",
      validation: { min: 1, max: 5 },
    } as unknown as Question;
  }

  // shortText default
  return {
    ...base,
    type: "shortText",
    subtype: "text",
    validation: { minLength: 0, maxLength: 280 },
  } as unknown as Question;
}

// ===== Lead gate helpers (DRY) =====
type LeadGateFields = Array<"email" | "name" | "phone">;
type LeadGateConfig = {
  enabled: boolean;
  required: boolean;
  fields: LeadGateFields;
  leadGateShowBeforeIndex: number | null;
  marketingConsent?: { label: string; required: boolean };
  privacyLink?: string;
};

function getLeadGateConfig(draft: QuizDraftPayload | null): LeadGateConfig {
  const lg = draft?.C?.leadGate;
  const rawIdx = (lg as unknown as { leadGateShowBeforeIndex?: unknown })
    ?.leadGateShowBeforeIndex;
  const idx =
    typeof rawIdx === "number" && Number.isFinite(rawIdx)
      ? Math.max(0, Math.floor(rawIdx))
      : null;
  return {
    enabled: lg?.enabled ?? false,
    required: lg?.required ?? false,
    fields: (lg?.fields ?? []) as LeadGateFields,
    leadGateShowBeforeIndex: idx,
    marketingConsent: lg?.marketingConsent,
    privacyLink: lg?.privacyLink,
  };
}

function updateLeadGate(
  updater:
    | Partial<LeadGateConfig>
    | ((prev: LeadGateConfig) => Partial<LeadGateConfig> | LeadGateConfig),
): void {
  const st = useQuizDraftStore.getState();
  const d = st.draft;
  if (!d) return;
  const prev = getLeadGateConfig(d);
  const patch: Partial<LeadGateConfig> | LeadGateConfig =
    typeof updater === "function"
      ? (
          updater as (
            p: LeadGateConfig,
          ) => Partial<LeadGateConfig> | LeadGateConfig
        )(prev)
      : updater;
  const next: LeadGateConfig = { ...prev, ...patch } as LeadGateConfig;
  const C = { ...(d.C ?? {}), leadGate: next } as QuizDraftPayload["C"];
  useQuizDraftStore.getState().setStatePatch({ C });
}

export const useQuizDraftStore = create<DraftStore>(
  () =>
    ({
      // ===== Core state =====
      quizId: null,
      draft: null,
      status: "idle",
      error: undefined,
      dirty: false,
      lastSavedAt: undefined,

      init: ({ quizId, payload, lastSavedAt, hydratedFrom }) => {
        // Initialize store with a known source of truth and note hydration status.
        useQuizDraftStore.setState({
          quizId,
          draft: payload,
          lastSavedAt: lastSavedAt ?? Date.now(),
          dirty: false,
        });

        // If we hydrated from a server copy, write a snapshot to localStorage.
        if (hydratedFrom !== "local") {
          writeLocalSnapshot(
            storageKey(quizId),
            payload,
            lastSavedAt ?? Date.now(),
            (hydratedFrom ?? "server") as "local" | "server",
          );
        }
      },

      // Internal, do not use directly outside of this file
      setStatePatch: (patch) => {
        // Merge partial updates into the draft and mark dirty.
        const { draft } = useQuizDraftStore.getState();
        const next: QuizDraftPayload | null = draft
          ? ({ ...draft, ...patch } as QuizDraftPayload)
          : (patch as QuizDraftPayload);
        useQuizDraftStore.setState({
          draft: next,
          dirty: true,
          status: "idle",
          error: undefined,
        });

        // Local/remote persistence is handled by useDraftPersistence hook
      },

      registerSaver: (fn) => {
        // Provide server persistence implementation to the store.
        registeredSaveFn = fn;
      },

      forceSave: async () => {
        // Explicit save for critical actions (e.g., publish). Updates status visibly.
        const { quizId, draft } = useQuizDraftStore.getState();
        if (!quizId || !draft || !registeredSaveFn)
          return {
            success: false,
            error: {
              code: "UNINITIALIZED",
              message: "Missing quizid/draft or save function",
            },
          };
        useQuizDraftStore.setState({ status: "saving", error: undefined });
        try {
          const res = await registeredSaveFn({ quizId, payload: draft });
          if (res.ok) {
            useQuizDraftStore.setState({
              lastSavedAt: res.updatedAt,
              dirty: false,
              status: "saved",
              error: undefined,
            });
            writeLocalSnapshot(
              storageKey(quizId),
              draft,
              res.updatedAt,
              "server",
            );
            return { success: true, updatedAt: res.updatedAt };
          }
          useQuizDraftStore.setState({
            status: "error",
            error:
              (res as SaveErr).message ??
              (res as SaveErr).code ??
              "Save failed",
          });
          return { success: false, error: res as SaveErr };
        } catch (e) {
          useQuizDraftStore.setState({
            status: "error",
            error: e instanceof Error ? e.message : "Network error",
          });
          return {
            success: false,
            error: e instanceof Error ? e.message : "Network error",
          };
        }
      },

      resetToServer: (payload, updatedAt) => {
        // Replace draft with authoritative server state and persist a snapshot.
        const { quizId } = useQuizDraftStore.getState();
        useQuizDraftStore.setState({
          draft: payload,
          dirty: false,
          status: "idle",
          error: undefined,
          lastSavedAt: updatedAt,
        });
        if (quizId) {
          writeLocalSnapshot(
            storageKey(quizId),
            payload,
            updatedAt ?? Date.now(),
            "server",
          );
        }
      },

      // ===== Granular question actions =====
      addQuestion: (kind) => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return null;
        const id = generateQuestionId();
        const q: Question = createDefaultQuestion(kind, id);
        const Q = [...(d.Q ?? []), q as unknown as never];
        useQuizDraftStore.getState().setStatePatch({ Q });
        return id;
      },
      updatePrompt: (questionId, prompt) => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) =>
          q.id === questionId ? ({ ...q, prompt } as typeof q) : q,
        );
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      setOptional: (questionId, optional) => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) =>
          q.id === questionId ? ({ ...q, required: !optional } as typeof q) : q,
        );
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      convertQuestionType: (questionId, target) => {
        // Converts a question across supported types, carrying over shared fields.
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) => {
          if (q.id !== questionId) return q;
          if (target === "multiple-choice") {
            const existingOptions = ((
              q as unknown as { options?: Array<{ id: string; label: string }> }
            ).options ?? [
              { id: `${Date.now()}-1`, label: "Option 1" },
              { id: `${Date.now()}-2`, label: "Option 2" },
            ]) as Array<{ id: string; label: string }>;
            return {
              id: q.id,
              type: "single",
              prompt: q.prompt,
              hintText: (q as { hintText?: string }).hintText,
              required: q.required,
              validation: { allowNullIfOptional: false },
              options: existingOptions,
            } as typeof q;
          }
          if (target === "short-text") {
            return {
              id: q.id,
              type: "shortText",
              subtype: "text" as const,
              prompt: q.prompt,
              hintText: (q as { hintText?: string }).hintText,
              required: q.required,
              validation: { minLength: 0, maxLength: 280 },
            } as typeof q;
          }
          if (target === "number") {
            return {
              id: q.id,
              type: "shortText",
              subtype: "number" as const,
              prompt: q.prompt,
              hintText: (q as { hintText?: string }).hintText,
              required: q.required,
              validation: { minValue: 0, maxValue: 100, integer: false },
            } as typeof q;
          }
          if (target === "likert") {
            return {
              id: q.id,
              type: "likert",
              prompt: q.prompt,
              hintText: (q as { hintText?: string }).hintText,
              required: q.required,
              validation: { min: 1, max: 5 },
            } as typeof q;
          }
          // Defensive fallback: return original question when target doesn't match known types
          return q;
        });
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      setMultiple: (questionId, enable) => {
        // Toggle between single and multi-select while preserving options.
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) => {
          if (q.id !== questionId) return q;
          if (enable) {
            // Convert to multi from single
            const options = ((
              q as unknown as { options?: Array<{ id: string; label: string }> }
            ).options ?? []) as Array<{ id: string; label: string }>;
            const maxSelections = Math.max(1, options.length);
            return {
              id: q.id,
              type: "multi",
              prompt: q.prompt,
              hintText: (q as { hintText?: string }).hintText,
              required: q.required,
              validation: { minSelections: 0, maxSelections },
              options,
            } as typeof q;
          }
          // Convert to single from multi
          const options = ((
            q as unknown as { options?: Array<{ id: string; label: string }> }
          ).options ?? []) as Array<{ id: string; label: string }>;
          return {
            id: q.id,
            type: "single",
            prompt: q.prompt,
            hintText: (q as { hintText?: string }).hintText,
            required: q.required,
            validation: { allowNullIfOptional: false },
            options,
          } as typeof q;
        });
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      addOption: (questionId, label = "Option") => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) => {
          if (q.id !== questionId) return q;
          const current = ((
            q as unknown as { options?: Array<{ id: string; label: string }> }
          ).options ?? []) as Array<{
            id: string;
            label: string;
          }>;
          const options = [...current, { id: `${Date.now()}`, label }];
          return { ...q, options } as typeof q;
        });
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      removeOption: (questionId, index) => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) => {
          if (q.id !== questionId) return q;
          const current = ((
            q as unknown as { options?: Array<{ id: string; label: string }> }
          ).options ?? []) as Array<{
            id: string;
            label: string;
          }>;
          const options = current.filter((_o, i) => i !== index);
          return { ...q, options } as typeof q;
        });
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      updateOptionLabel: (questionId, index, label) => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) => {
          if (q.id !== questionId) return q;
          const current = ((
            q as unknown as { options?: Array<{ id: string; label: string }> }
          ).options ?? []) as Array<{
            id: string;
            label: string;
          }>;
          const options = current.map((o, i) =>
            i === index ? { ...o, label } : o,
          );
          return { ...q, options } as typeof q;
        });
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      setAllowNullIfOptional: (questionId, allow) => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) =>
          q.id === questionId
            ? ({
                ...q,
                validation: {
                  ...((
                    q as unknown as {
                      validation?: { allowNullIfOptional?: boolean };
                    }
                  ).validation ?? {}),
                  allowNullIfOptional: allow,
                },
              } as typeof q)
            : q,
        );
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      setMinSelections: (questionId, value) => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) =>
          q.id === questionId
            ? ({
                ...q,
                validation: {
                  ...((
                    q as unknown as {
                      validation?: {
                        minSelections?: number;
                        maxSelections?: number;
                      };
                    }
                  ).validation ?? {}),
                  minSelections: Math.max(0, value),
                },
              } as typeof q)
            : q,
        );
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      setMaxSelections: (questionId, value) => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) =>
          q.id === questionId
            ? ({
                ...q,
                validation: {
                  ...((
                    q as unknown as {
                      validation?: {
                        minSelections?: number;
                        maxSelections?: number;
                      };
                    }
                  ).validation ?? {}),
                  maxSelections: Math.max(0, value),
                },
              } as typeof q)
            : q,
        );
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      setLikertMin: (questionId, value) => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) =>
          q.id === questionId
            ? ({
                ...q,
                validation: {
                  ...((
                    q as unknown as {
                      validation?: { min?: number; max?: number };
                    }
                  ).validation ?? {}),
                  min: value,
                },
              } as typeof q)
            : q,
        );
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      setLikertMax: (questionId, value) => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) =>
          q.id === questionId
            ? ({
                ...q,
                validation: {
                  ...((
                    q as unknown as {
                      validation?: { min?: number; max?: number };
                    }
                  ).validation ?? {}),
                  max: value,
                },
              } as typeof q)
            : q,
        );
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      setShortTextSubtype: (questionId, subtype) => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) => {
          if (q.id !== questionId) return q;
          const isShortText =
            (q as unknown as { type?: string }).type === "shortText";
          if (!isShortText) return q;
          return {
            ...(q as unknown as {
              type: "shortText";
              subtype?: "text" | "number";
            }),
            subtype,
          } as typeof q;
        });
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      setTextMinLength: (questionId, value) => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) =>
          q.id === questionId
            ? ({
                ...q,
                validation: {
                  ...((q as unknown as { validation?: { minLength?: number } })
                    .validation ?? {}),
                  minLength: Math.max(0, value),
                },
              } as typeof q)
            : q,
        );
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      setTextMaxLength: (questionId, value) => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) =>
          q.id === questionId
            ? ({
                ...q,
                validation: {
                  ...((q as unknown as { validation?: { maxLength?: number } })
                    .validation ?? {}),
                  maxLength: Math.max(0, value),
                },
              } as typeof q)
            : q,
        );
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      setTextPattern: (questionId, pattern) => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) =>
          q.id === questionId
            ? ({
                ...q,
                validation: {
                  ...((q as unknown as { validation?: { pattern?: string } })
                    .validation ?? {}),
                  pattern,
                },
              } as typeof q)
            : q,
        );
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      setNumberMinValue: (questionId, value) => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) =>
          q.id === questionId
            ? ({
                ...q,
                validation: {
                  ...((q as unknown as { validation?: { minValue?: number } })
                    .validation ?? {}),
                  minValue: value,
                },
              } as typeof q)
            : q,
        );
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      setNumberMaxValue: (questionId, value) => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) =>
          q.id === questionId
            ? ({
                ...q,
                validation: {
                  ...((q as unknown as { validation?: { maxValue?: number } })
                    .validation ?? {}),
                  maxValue: value,
                },
              } as typeof q)
            : q,
        );
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      setNumberInteger: (questionId, integer) => {
        const st = useQuizDraftStore.getState();
        const d = st.draft;
        if (!d) return;
        const Q = (d.Q ?? []).map((q) =>
          q.id === questionId
            ? ({
                ...q,
                validation: {
                  ...((q as unknown as { validation?: { integer?: boolean } })
                    .validation ?? {}),
                  integer,
                },
              } as typeof q)
            : q,
        );
        useQuizDraftStore.getState().setStatePatch({ Q });
      },

      // ===== Lead gate configuration actions =====
      setLeadGateEnabled: (enabled) => updateLeadGate({ enabled }),

      setLeadGateRequired: (required) => updateLeadGate({ required }),

      setLeadGateFields: (fields) =>
        updateLeadGate({
          fields: Array.from(new Set(fields)) as LeadGateFields,
        }),

      setLeadGateShowBeforeIndex: (index) => {
        if (index === null) {
          updateLeadGate({ leadGateShowBeforeIndex: null });
          return;
        }
        const qLen = useQuizDraftStore.getState().draft?.Q?.length ?? 0;
        const safe = Math.max(
          0,
          Math.min(Math.floor(index), Math.max(0, qLen - 1)),
        );
        updateLeadGate({ leadGateShowBeforeIndex: safe });
      },

      setLeadGateMarketingConsentRequired: (required) =>
        updateLeadGate((prev) => ({
          marketingConsent: {
            label: prev.marketingConsent?.label ?? "",
            required,
          },
        })),

      setLeadGateMarketingConsentLabel: (label) =>
        updateLeadGate((prev) => ({
          marketingConsent: {
            label,
            required: prev.marketingConsent?.required ?? false,
          },
        })),

      setLeadGatePrivacyLink: (url) => updateLeadGate({ privacyLink: url }),
    }) as DraftStore,
);

// Derived selector: memoized selected question combining canvas + draft stores
export function useSelectedQuestion(): Question | null {
  const draft = useQuizDraftStore((s) => s.draft);
  const selectedId = useCanvasStore((s) => s.selectedQuestionId);
  return useMemo(
    () => (draft?.Q ?? []).find((q) => q.id === selectedId) ?? null,
    [draft, selectedId],
  );
}
