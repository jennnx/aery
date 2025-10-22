import process from 'node:process';
import type { Id } from '@aery/backend/_generated/dataModel';
import type { QuizDraftPayload } from '@aery/types';
import { QuizDraftPayloadSchema } from '@aery/types';
import type {
  DraftStatus,
  SliceGet,
  SliceSet,
} from '@/feature/quizzes/editor/hooks/quiz-draft-shared';

// DraftStatus is shared across slices; import from shared

export type SaveOk = { ok: true; updatedAt: number };
export type SaveErr = { ok: false; code?: string; message?: string };
export type SaveFn = (args: {
  quizId: Id<'quizzes'>;
  payload: QuizDraftPayload;
  expectedUpdatedAt?: number;
}) => Promise<SaveOk | SaveErr>;

let registeredSaveFn: SaveFn | null = null;

export type CoreSliceState = {
  quizId: Id<'quizzes'> | null;
  draftId: Id<'quizDrafts'> | null;
  draft: QuizDraftPayload | null;
  status: DraftStatus;
  error?: string;
  dirty: boolean;
  lastSavedAt?: number;
};

export type CoreSliceActions = {
  init: (args: {
    quizId: Id<'quizzes'>;
    draftId?: Id<'quizDrafts'>;
    payload: QuizDraftPayload;
    lastSavedAt?: number;
  }) => void;
  setStatePatch: (patch: Partial<QuizDraftPayload>) => void;
  registerSaver: (fn: SaveFn) => void;
  forceSave: () => Promise<
    { success: true; updatedAt: number } | { success: false; error: SaveErr }
  >;
  resetToServer: (payload: QuizDraftPayload, updatedAt?: number) => void;
};

export type CreateCoreSlice = (
  set: SliceSet<CoreSliceState & CoreSliceActions>,
  get: SliceGet<CoreSliceState & CoreSliceActions>
) => CoreSliceState & CoreSliceActions;

export const createCoreSlice: CreateCoreSlice = (set, get) => ({
  quizId: null,
  draftId: null,
  draft: null,
  status: 'idle',
  error: undefined,
  dirty: false,
  lastSavedAt: undefined,

  init: ({ quizId, draftId, payload, lastSavedAt }) => {
    set(state => {
      state.quizId = quizId;
      state.draftId = draftId ?? null;
      state.draft = payload;
      state.lastSavedAt = lastSavedAt;
      state.dirty = false;
      state.status = 'idle';
      state.error = undefined;
    });
  },

  setStatePatch: patch => {
    set(state => {
      if (!state.draft) return;
      // Avoid cloning whole draft; mutate in place under Immer
      Object.assign(state.draft, patch);
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
    if (process.env.NODE_ENV !== 'production') {
      const current = get().draft;
      if (current) {
        const parsed = QuizDraftPayloadSchema.safeParse(current);
        if (!parsed.success) {
          console.warn('Draft schema warning:', parsed.error.message);
        }
      }
    }
  },

  registerSaver: fn => {
    registeredSaveFn = fn;
  },

  forceSave: async () => {
    const { quizId, draft } = get();
    if (!(quizId && draft && registeredSaveFn))
      return {
        success: false,
        error: {
          ok: false,
          code: 'UNINITIALIZED',
          message: 'Missing quizid/draft or save function',
        },
      } as const;

    const parsed = QuizDraftPayloadSchema.safeParse(draft);
    if (!parsed.success) {
      set(state => {
        state.status = 'error';
        state.error = parsed.error.message;
      });
      return {
        success: false,
        error: { ok: false, message: parsed.error.message },
      } as const;
    }

    set(state => {
      state.status = 'saving';
      state.error = undefined;
    });
    try {
      const res = await registeredSaveFn({
        quizId,
        payload: draft,
        expectedUpdatedAt: get().lastSavedAt,
      });
      if (res.ok) {
        set(state => {
          // Ignore stale acknowledgements
          if (state.lastSavedAt && res.updatedAt < state.lastSavedAt) return;
          state.lastSavedAt = res.updatedAt;
          state.dirty = false;
          state.status = 'saved';
          state.error = undefined;
        });
        return { success: true, updatedAt: res.updatedAt } as const;
      }
      set(state => {
        state.status = 'error';
        state.error = res.message ?? res.code ?? 'Save failed';
      });
      return { success: false, error: res } as const;
    } catch (e) {
      set(state => {
        state.status = 'error';
        state.error = e instanceof Error ? e.message : 'Network error';
      });
      return {
        success: false,
        error:
          e instanceof Error
            ? ({ ok: false, message: e.message } as SaveErr)
            : ({ ok: false, message: 'Network error' } as SaveErr),
      } as const;
    }
  },

  resetToServer: (payload, updatedAt) => {
    set(state => {
      state.draft = payload;
      state.dirty = false;
      state.status = 'idle';
      state.error = undefined;
      if (typeof updatedAt === 'number') state.lastSavedAt = updatedAt;
    });
  },
});
