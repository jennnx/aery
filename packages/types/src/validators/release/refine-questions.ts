import { z } from 'zod';
import { isRecord } from './_shared';

// Cross-question validations for Release payload
// - Unique question ids across Q
// - Unique option ids within each single/multi question
export function refineQuestions(
  val: { Q: ReadonlyArray<unknown> },
  ctx: z.RefinementCtx
): void {
  if (!Array.isArray(val.Q)) return;

  // Unique question ids across Q
  const seenQuestionIds = new Set<string>();
  for (let i = 0; i < val.Q.length; i++) {
    const q = val.Q[i];
    if (!isRecord(q)) continue;
    const qId = typeof q.id === 'string' ? q.id : undefined;
    if (!qId) continue;
    if (seenQuestionIds.has(qId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['Q', i, 'id'],
        message: `duplicate question id '${qId}'`,
      });
    } else {
      seenQuestionIds.add(qId);
    }

    // Unique option ids within each single/multi question
    const qType = typeof q.type === 'string' ? q.type : undefined;
    const options = Array.isArray(q.options)
      ? (q.options as ReadonlyArray<unknown>)
      : undefined;
    if ((qType === 'single' || qType === 'multi') && options) {
      const seenOptionIds = new Set<string>();
      for (let j = 0; j < options.length; j++) {
        const opt = options[j];
        if (!isRecord(opt)) continue;
        const optId = typeof opt.id === 'string' ? opt.id : undefined;
        if (!optId) continue;
        if (seenOptionIds.has(optId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['Q', i, 'options', j, 'id'],
            message: `duplicate option id '${optId}'`,
          });
        } else {
          seenOptionIds.add(optId);
        }
      }
    }
  }
}
