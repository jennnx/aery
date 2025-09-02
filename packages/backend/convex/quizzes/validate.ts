// Pure validator for quiz Release payloads.
// Exports a function safe to call from Convex mutations (no DB access).

import { validateReleasePayload as sharedValidate } from '@aery/types';

export type ValidationResult = ReturnType<typeof sharedValidate>;

export function validateReleasePayload(payload: unknown): ValidationResult {
  // Delegate to the shared strict validator to avoid drift with docs.
  return sharedValidate(payload);
}
