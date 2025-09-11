import { z } from 'zod';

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
  // Minimal schemas to avoid circular imports
  const LocalQuestionIdZ = z.object({ id: z.string() });
  const LocalChoiceQuestionZ = z.object({
    type: z.enum(['single', 'multi']),
    options: z.array(z.object({ id: z.string() })),
  });
  for (let i = 0; i < val.Q.length; i++) {
    const q = val.Q[i];
    const idParsed = LocalQuestionIdZ.safeParse(q);
    if (!idParsed.success) continue;
    const qId = idParsed.data.id;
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
    const choiceParsed = LocalChoiceQuestionZ.safeParse(q);
    if (choiceParsed.success) {
      const seenOptionIds = new Set<string>();
      choiceParsed.data.options.forEach((opt, j) => {
        if (seenOptionIds.has(opt.id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['Q', i, 'options', j, 'id'],
            message: `duplicate option id '${opt.id}'`,
          });
        } else {
          seenOptionIds.add(opt.id);
        }
      });
    }
  }
}
