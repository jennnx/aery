import { SubmissionResultSchema } from "../index";
import { formatJsonPath } from "./format-json-path";

export type SubmissionValidationResult =
  | { ok: true }
  | { ok: false; errors: Array<string> };

/**
 * Submission result validator
 *
 * Contract
 * - Pure and deterministic (no IO / DB access)
 * - Validates that a result object matches the required shape for its `mode`
 * - Returns `{ ok: true }` or `{ ok: false, errors: string[] }` with JSONPath-like pointers
 *
 * UI example
 * - Use the same JSONPath parsing shown in validateReleasePayload docs to anchor messages to UI fields.
 */
export function validateSubmissionResult(
  result: unknown,
): SubmissionValidationResult {
  const parsed = SubmissionResultSchema.safeParse(result);
  if (parsed.success) return { ok: true };
  const errors = parsed.error.issues.map((issue) => {
    const path = formatJsonPath(issue.path as Array<string | number>);
    return `${path}: ${issue.message}`;
  });
  return { ok: false, errors };
}
