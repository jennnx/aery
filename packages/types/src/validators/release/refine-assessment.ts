import { z } from 'zod';
import { isRecord } from './_shared';

// Assessment/Benchmark mode cross-field checks beyond structural Zod
// - Ensure benchmarks reference valid Q ids (friendly errors)
export function refineAssessment(
  val: { Q: ReadonlyArray<unknown>; L?: unknown },
  ctx: z.RefinementCtx
): void {
  const isAssessment =
    (val?.L as { quizType?: unknown } | undefined)?.quizType ===
    'assessment-benchmark';
  if (!isAssessment) return;

  const bms = Array.isArray(
    (val.L as { benchmarks?: unknown } | undefined)?.benchmarks
  )
    ? ((val.L as { benchmarks?: unknown }).benchmarks as ReadonlyArray<unknown>)
    : [];

  // Set of valid Q ids
  const validQIds = new Set<string>(
    Array.isArray(val.Q)
      ? val.Q.filter(q => isRecord(q) && typeof q.id === 'string').map(
          q => (q as { id: string }).id
        )
      : []
  );

  for (let i = 0; i < bms.length; i++) {
    const b = bms[i];
    if (!isRecord(b)) continue;
    const aq = Array.isArray(b.associatedQuestions)
      ? (b.associatedQuestions as ReadonlyArray<unknown>)
      : [];
    if (aq.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['L', 'benchmarks', i, 'associatedQuestions'],
        message: 'must not be empty',
      });
    }
    const seenAQ = new Set<string>();
    for (let j = 0; j < aq.length; j++) {
      const qid = aq[j];
      if (typeof qid !== 'string' || !/\S/.test(qid)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['L', 'benchmarks', i, 'associatedQuestions', j],
          message: 'must be a non-empty string',
        });
        continue;
      }
      if (seenAQ.has(qid)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['L', 'benchmarks', i, 'associatedQuestions', j],
          message: `duplicate reference to question '${qid}'`,
        });
        continue;
      }
      seenAQ.add(qid);
      if (!validQIds.has(qid)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['L', 'benchmarks', i, 'associatedQuestions', j],
          message: `'${qid}' does not exist in Q`,
        });
      }
    }
  }
}
