import type { QuizDraftPayload, QuizReleasePayload } from '../index';
import { validateReleasePayload } from './validate-release-payload';

export type DraftAsReleaseValidationResult =
  | { ok: true; payload: QuizReleasePayload }
  | { ok: false; errors: Array<string> };

/**
 * Client-side helper: validates if a draft would pass release validation
 *
 * This is a convenience wrapper around validateReleasePayload that accepts
 * QuizDraftPayload for type safety in editor/preview contexts.
 *
 * When validation succeeds, returns the validated payload typed as QuizReleasePayload.
 * This allows callers to safely use Release-typed data (e.g., QuestionRelease[])
 * without manual type assertions.
 *
 * Returns:
 * - `{ ok: true, payload: QuizReleasePayload }` if the draft is valid as a release
 * - `{ ok: false, errors: string[] }` with JSONPath-formatted errors
 *
 * Example usage:
 * ```ts
 * const result = validateDraftAsRelease(draft);
 * if (!result.ok) {
 *   // Show errors to user: result.errors
 *   return;
 * }
 * // Use result.payload.Q (typed as QuestionRelease[])
 * const questions = result.payload.Q;
 * ```
 */
export function validateDraftAsRelease(draft: QuizDraftPayload): DraftAsReleaseValidationResult {
  const validation = validateReleasePayload(draft as unknown);
  if (!validation.ok) {
    return { ok: false, errors: validation.errors };
  }
  // Validation passed - draft structure matches release schema exactly
  // Safe to cast to QuizReleasePayload
  return { ok: true, payload: draft as QuizReleasePayload };
}
