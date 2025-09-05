import {
  AICheckSchema,
  EligibilityRuleSchema,
  QuizReleasePayloadSchema,
} from '../index';
import { formatJsonPath } from './format-json-path';

export type ReleaseValidationResult =
  | { ok: true }
  | { ok: false; errors: Array<string> };

/**
 * Publish-time Release validator
 *
 * Contract
 * - Pure and deterministic (no IO / DB access)
 * - Accepts an unknown `payload` and returns:
 *   - `{ ok: true }` when valid
 *   - `{ ok: false, errors: string[] }` when invalid
 * - Errors are actionable strings that include a JSONPath-like pointer to the failing field
 *
 * Error path format
 * - All error strings begin with a path prefix and a colon, for example:
 *   - `$.Q[0].options[2].id: duplicate option id 'opt_a'`
 *   - `$.L.eligibility.rules[1]: 'in' is only allowed for single/multi questions`
 * - Paths use a simplified JSONPath: `$` is the root, `.` separates object fields, `[n]` indexes into arrays
 * - Non-identifier object keys are quoted and escaped, e.g., $['foo-bar'] or $['a.b']
 *
 * UI surfacing (example)
 * - The UI can parse these paths to map errors directly to form controls, highlight fields, and focus scroll.
 * - Minimal parser example:
 * ```ts
 * type ParsedError = { path: Array<string | number>; message: string };
 *
 * function parseError(err: string): ParsedError {
 *   const [pathStr, ...rest] = err.split(": ");
 *   const message = rest.join(": ") || "";
 *   // pathStr like $.Q[0].options[2].id
 *   const tokens: Array<string | number> = [];
 *   const segs = pathStr.replace(/^\$\.?/, "").split(".");
 *   for (const seg of segs) {
 *     // split field and indices, e.g. "options[2]" -> ["options", 2]
 *     const re = /([^\[]+)(\[(\d+)\])?/g;
 *     let m: RegExpExecArray | null;
 *     while ((m = re.exec(seg))) {
 *       if (m[1]) tokens.push(m[1]);
 *       if (m[3]) tokens.push(Number(m[3]));
 *     }
 *   }
 *   return { path: tokens, message };
 * }
 * ```
 * - With the parsed `path`, the UI can compute stable element ids (e.g., `Q.0.options.2.id`) to link errors to fields.
 *
 * Authoring guidance
 * - Validate early in the publish flow to surface precise, field-level guidance.
 * - Treat errors as non-fatal UX feedback; allow quick iteration to resolve them.
 * - Keep Draft autosaves using the looser Draft schema; reserve this validator for Release publish.
 *
 * Performance
 * - Single-pass Zod structural validation + targeted cross-field checks; safe to call on each publish attempt.
 *
 * See also
 * - docs/quiz-data-model.md — source of truth for validation rules
 * - packages/backend/convex/quizzes/validate.ts — backend-local wrapper
 * - validateSubmissionResult — per-mode submission result validator
 */
export function validateReleasePayload(
  payload: unknown
): ReleaseValidationResult {
  const errors: Array<string> = [];

  // 1) Structural validation via Zod
  const parsed = QuizReleasePayloadSchema.safeParse(payload);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const path = formatJsonPath(issue.path as Array<string | number>);
      errors.push(`${path}: ${issue.message}`);
    }
  }

  // Work with best-effort typed value when structural parse failed
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const val: any = parsed.success ? parsed.data : payload;

  // 2) Cross-field checks if shapes exist
  try {
    if (val && Array.isArray(val.Q)) {
      // 2a) Unique question IDs
      const seenQuestionIds = new Set<string>();
      for (let i = 0; i < val.Q.length; i++) {
        const q = val.Q[i];
        if (!q || typeof q.id !== 'string') continue;
        if (seenQuestionIds.has(q.id)) {
          errors.push(`$.Q[${i}].id: duplicate question id '${q.id}'`);
        } else {
          seenQuestionIds.add(q.id);
        }

        // 2b) Unique option IDs within each select question
        if (
          (q.type === 'single' || q.type === 'multi') &&
          Array.isArray(q.options)
        ) {
          const seenOptionIds = new Set<string>();
          for (let j = 0; j < q.options.length; j++) {
            const opt = q.options[j];
            if (!opt || typeof opt.id !== 'string') continue;
            if (seenOptionIds.has(opt.id)) {
              errors.push(
                `$.Q[${i}].options[${j}].id: duplicate option id '${opt.id}'`
              );
            } else {
              seenOptionIds.add(opt.id);
            }
          }
        }
      }
    }

    // 2c) Assessment-Benchmark specifics
    const isAssessment = val?.L?.quizType === 'assessment-benchmark';
    if (isAssessment) {
      // Ensure benchmarks exist and have unique ids (structural Zod already checks uniqueness, but surface friendly messages)
      const bms: unknown = val?.L?.benchmarks ?? [];
      const count = Array.isArray(bms) ? bms.length : 0;
      if (!Array.isArray(bms) || count < 3) {
        errors.push(
          `$.L.benchmarks: must include at least 3 benchmarks (found ${count})`
        );
      }
      if (Array.isArray(bms)) {
        const seen = new Set<string>();
        for (let i = 0; i < bms.length; i++) {
          const b = bms[i] as { id?: string; associatedQuestions?: string[] };
          if (typeof b?.id === 'string') {
            if (seen.has(b.id)) {
              errors.push(
                `$.L.benchmarks[${i}].id: duplicate benchmark id '${b.id}'`
              );
            } else {
              seen.add(b.id);
            }
          }
        }
        // Validate that associatedQuestions reference valid question ids
        const validQIds = new Set<string>(
          Array.isArray(val?.Q)
            ? (val.Q as unknown[])
                .filter(
                  (q): q is { id: string } =>
                    !!q && typeof (q as { id?: unknown }).id === 'string'
                )
                .map(q => q.id)
            : []
        );
        for (let i = 0; i < bms.length; i++) {
          const b = bms[i] as { associatedQuestions?: unknown };
          const aq = Array.isArray(b?.associatedQuestions)
            ? (b.associatedQuestions as string[])
            : [];
          const seenAQ = new Set<string>();
          for (let j = 0; j < aq.length; j++) {
            const qid = aq[j];
            if (typeof qid !== 'string' || !/\S/.test(qid)) {
              errors.push(
                `$.L.benchmarks[${i}].associatedQuestions[${j}]: must be a non-empty string`
              );
              continue;
            }
            if (seenAQ.has(qid)) {
              errors.push(
                `$.L.benchmarks[${i}].associatedQuestions[${j}]: duplicate reference to question '${qid}'`
              );
              continue;
            }
            seenAQ.add(qid);
            if (!validQIds.has(qid)) {
              errors.push(
                `$.L.benchmarks[${i}].associatedQuestions[${j}]: '${qid}' does not exist in Q`
              );
            }
          }
        }
      }

      // Require non-empty synthesisPrompt
      const syn = val?.L?.synthesisPrompt;
      if (!(typeof syn === 'string' && /\S/.test(syn))) {
        errors.push('$.L.synthesisPrompt: required for assessment-benchmark');
      }
    }

    // 2d) Eligibility rules and aiChecks constraints (applies across modes when present)
    const hasEligibility =
      Boolean(val?.L?.eligibility) && typeof val.L.eligibility === 'object';
    if (hasEligibility) {
      const elig = val.L.eligibility;
      const rules: unknown = elig.rules ?? [];
      const aiChecks: unknown = elig.aiChecks ?? [];

      // Build a lookup of question by id and type for operator compatibility checks
      const questionById: Record<string, unknown> = {};
      if (Array.isArray(val?.Q)) {
        for (const q of val.Q) {
          if (q && typeof q.id === 'string') questionById[q.id] = q;
        }
      }

      // Validate aiChecks reference shortText questions only
      if (Array.isArray(aiChecks)) {
        for (let k = 0; k < aiChecks.length; k++) {
          const chk = aiChecks[k];
          const parsedCheck = AICheckSchema.safeParse(chk);
          if (!parsedCheck.success) continue;
          const q = questionById[parsedCheck.data.questionId];
          if (!q) {
            errors.push(
              `$.L.eligibility.aiChecks[${k}].questionId: '${parsedCheck.data.questionId}' does not exist in Q`
            );
            continue;
          }
          const qType = (q as { type?: string }).type;
          if (qType !== 'shortText') {
            errors.push(
              `$.L.eligibility.aiChecks[${k}].questionId: must reference a shortText question`
            );
          }
        }
      }

      // Validate operator/type compatibility for rules
      if (Array.isArray(rules)) {
        for (let rIdx = 0; rIdx < rules.length; rIdx++) {
          const rParsed = EligibilityRuleSchema.safeParse(rules[rIdx]);
          if (!rParsed.success) continue;
          const r = rParsed.data;
          const q = questionById[r.questionId] as
            | { type?: string; subtype?: string }
            | undefined;
          if (!q) {
            errors.push(
              `$.L.eligibility.rules[${rIdx}].questionId: '${r.questionId}' does not exist in Q`
            );
            continue;
          }
          const qType = q.type;
          const qSubtype = q.subtype as undefined | 'text' | 'number';

          // 'in' only for select questions
          if (r.op === 'in' && !(qType === 'single' || qType === 'multi')) {
            errors.push(
              `$.L.eligibility.rules[${rIdx}]: 'in' is only allowed for single/multi questions`
            );
          }

          // 'contains' only for shortText(text)
          if (r.op === 'contains') {
            if (!(qType === 'shortText' && qSubtype === 'text')) {
              errors.push(
                `$.L.eligibility.rules[${rIdx}]: 'contains' is only allowed for shortText(text) questions`
              );
            }
          }

          // Numeric ops: >, >=, <, <= allowed for likert and shortText(number)
          if (['>', '>=', '<', '<='].includes(r.op)) {
            const isLikert = qType === 'likert';
            const isNumericShort =
              qType === 'shortText' && qSubtype === 'number';
            if (!(isLikert || isNumericShort)) {
              errors.push(
                `$.L.eligibility.rules[${rIdx}]: numeric operator '${r.op}' requires likert or shortText(number) question`
              );
            }
            // Also ensure the rule value is a number for numeric ops
            if (typeof r.value !== 'number') {
              errors.push(
                `$.L.eligibility.rules[${rIdx}].value: must be a number for operator '${r.op}'`
              );
            }
          }
        }
      }
    }
  } catch {
    // Defensive: never throw; accumulate what we could
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true };
}
