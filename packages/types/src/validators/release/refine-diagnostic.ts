import { z } from 'zod';
import { isRecord } from './_shared';

// Diagnostic mode validations that operate across the themes array
// - Ensure unique theme ids
// - Provide clear, path-specific errors
export function refineDiagnostic(
  val: { L?: unknown },
  ctx: Pick<z.RefinementCtx, 'addIssue'>
): void {
  const L = isRecord(val.L) ? (val.L as Record<string, unknown>) : undefined;
  if (!L || L.quizType !== 'diagnostic') return;

  const themes = Array.isArray(L.themes)
    ? (L.themes as ReadonlyArray<unknown>)
    : [];

  // Unique theme ids within L.themes
  const seen = new Set<string>();
  for (let i = 0; i < themes.length; i++) {
    const th = themes[i];
    if (!isRecord(th)) continue;
    const id = typeof th.id === 'string' ? th.id : undefined;
    if (!id) continue;
    if (seen.has(id)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['L', 'themes', i, 'id'],
        message: `duplicate theme id '${id}'`,
      });
    } else {
      seen.add(id);
    }
  }
}

