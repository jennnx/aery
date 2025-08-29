import type { Id } from "@aery/backend/_generated/dataModel";
import type { QuizDraftPayload } from "@aery/types";
import { QuizDraftPayloadSchema } from "@aery/types";
import { writeLocalSnapshot } from "@/hooks/draft-snapshot";
import { storageKey } from "@/lib/draft-storage";

export type DraftStatus = "idle" | "saving" | "saved" | "error";

export type SaveOk = { ok: true; updatedAt: number };
export type SaveErr = { ok: false; code?: string; message?: string };
export type SaveFn = (args: {
  quizId: Id<"quizzes">;
  payload: QuizDraftPayload;
}) => Promise<SaveOk | SaveErr>;

let registeredSaveFn: SaveFn | null = null;

export type CoreSliceState = {
  quizId: Id<"quizzes"> | null;
  draft: QuizDraftPayload | null;
  status: DraftStatus;
  error?: string;
  dirty: boolean;
  lastSavedAt?: number;
};

export type CoreSliceActions = {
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
};

export type CreateCoreSlice = (
  set: (fn: (state: CoreSliceState & CoreSliceActions) => void) => void,
  get: () => CoreSliceState & CoreSliceActions,
) => CoreSliceState & CoreSliceActions;

export const createCoreSlice: CreateCoreSlice = (set, get) => ({
  quizId: null,
  draft: null,
  status: "idle",
  error: undefined,
  dirty: false,
  lastSavedAt: undefined,

  init: ({ quizId, payload, lastSavedAt, hydratedFrom }) => {
    set((state) => {
      state.quizId = quizId as CoreSliceState["quizId"];
      state.draft = payload as CoreSliceState["draft"];
      state.lastSavedAt = lastSavedAt ?? Date.now();
      state.dirty = false;
      state.status = "idle";
      state.error = undefined;
    });

    if (hydratedFrom !== "local") {
      writeLocalSnapshot(
        storageKey(quizId),
        payload,
        lastSavedAt ?? Date.now(),
        (hydratedFrom ?? "server") as "local" | "server",
      );
    }
  },

  setStatePatch: (patch) => {
    set((state) => {
      if (!state.draft) return;
      state.draft = { ...state.draft, ...patch } as QuizDraftPayload;
      state.dirty = true;
      state.status = "idle";
      state.error = undefined;
    });
    if (process.env.NODE_ENV !== "production") {
      const current = get().draft;
      if (current) {
        const parsed = QuizDraftPayloadSchema.safeParse(current);
        if (!parsed.success) {
          console.warn("Draft schema warning:", parsed.error.message);
        }
      }
    }
  },

  registerSaver: (fn) => {
    registeredSaveFn = fn;
  },

  forceSave: async () => {
    const { quizId, draft } = get();
    if (!quizId || !draft || !registeredSaveFn)
      return {
        success: false,
        error: {
          ok: false,
          code: "UNINITIALIZED",
          message: "Missing quizid/draft or save function",
        },
      } as const;

    const parsed = QuizDraftPayloadSchema.safeParse(draft);
    if (!parsed.success) {
      set((state) => {
        state.status = "error";
        state.error = parsed.error.message;
      });
      return {
        success: false,
        error: { ok: false, message: parsed.error.message },
      } as const;
    }

    set((state) => {
      state.status = "saving";
      state.error = undefined;
    });
    try {
      const res = await registeredSaveFn({ quizId, payload: draft });
      if (res.ok) {
        set((state) => {
          state.lastSavedAt = res.updatedAt;
          state.dirty = false;
          state.status = "saved";
          state.error = undefined;
        });
        writeLocalSnapshot(storageKey(quizId), draft, res.updatedAt, "server");
        return { success: true, updatedAt: res.updatedAt } as const;
      }
      set((state) => {
        state.status = "error";
        state.error = res.message ?? res.code ?? "Save failed";
      });
      return { success: false, error: res } as const;
    } catch (e) {
      set((state) => {
        state.status = "error";
        state.error = e instanceof Error ? e.message : "Network error";
      });
      return {
        success: false,
        error:
          e instanceof Error
            ? ({ ok: false, message: e.message } as SaveErr)
            : ({ ok: false, message: "Network error" } as SaveErr),
      } as const;
    }
  },

  resetToServer: (payload, updatedAt) => {
    const { quizId } = get();
    set((state) => {
      state.draft = payload as CoreSliceState["draft"];
      state.dirty = false;
      state.status = "idle";
      state.error = undefined;
      state.lastSavedAt = updatedAt;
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
});
