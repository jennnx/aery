import type { QuizDraftPayload } from '@aery/types';

/**
 * Shared base shape that all quiz draft slices can rely on when mutating.
 * This intentionally mirrors the common fields present on the bound store.
 */
export type DraftStatus = 'idle' | 'saving' | 'saved' | 'error';
export type SliceStoreBase = {
  draft: QuizDraftPayload | null;
  dirty: boolean;
  status: DraftStatus;
  error?: string;
};

export type SliceSet<TState extends SliceStoreBase> = (
  fn: (state: TState) => void
) => void;

export type SliceGet<TState extends SliceStoreBase> = () => TState;

/**
 * Helper to mutate the current draft safely with Immer while ensuring
 * consistent dirty/status/error flags across slices.
 * Note: mutate fields on the provided `draft` object; reassigning the `draft`
 * parameter will not update state.
 */
export function mutateDraft<TState extends SliceStoreBase>(
  set: SliceSet<TState>,
  recipe: (state: TState, draft: NonNullable<TState['draft']>) => void
): void {
  set(state => {
    const currentDraft = state.draft;
    if (!currentDraft) return;
    recipe(state, currentDraft);
    state.dirty = true;
    state.status = 'idle';
    state.error = undefined;
  });
}

/**
 * Inclusive clamp into [min, max], coercing value to an integer via Math.floor.
 */
export function clamp(value: number, min: number, max: number): number {
  const floor = Math.min(min, max);
  const ceil = Math.max(min, max);
  const v = Math.floor(value);
  if (v < floor) return floor;
  if (v > ceil) return ceil;
  return v;
}

/**
 * Returns a new array with duplicate entries removed, preserving order.
 */
export function uniqueArray<T>(items: ReadonlyArray<T>): Array<T> {
  const seen = new Set<T>();
  const result: Array<T> = [];
  for (const item of items) {
    if (seen.has(item)) continue;
    seen.add(item);
    result.push(item);
  }
  return result;
}
