import { z } from 'zod';
import { isRecord } from './_shared';

// Validations that require access to Q and L.eligibility simultaneously.
// - aiChecks must reference an existing shortText question
// - rules operator/type compatibility and numeric value type checking
export function refineEligibility(
  val: { Q: ReadonlyArray<unknown>; L?: unknown },
  ctx: z.RefinementCtx
): void {
  const elig =
    isRecord(val.L) && isRecord((val.L as Record<string, unknown>).eligibility)
      ? ((val.L as Record<string, unknown>).eligibility as Record<
          string,
          unknown
        >)
      : undefined;
  if (!elig) return;

  // Build map questionId -> { type, subtype?, optionIds? }
  type QInfo = {
    type?: unknown;
    subtype?: unknown;
    optionIds?: ReadonlySet<string>;
  };
  const questionById: Record<string, QInfo> = {};
  if (Array.isArray(val.Q)) {
    for (const q of val.Q) {
      if (isRecord(q) && typeof q.id === 'string') {
        const type = (q as Record<string, unknown>).type;
        const subtype = (q as Record<string, unknown>).subtype;
        let optionIds: ReadonlySet<string> | undefined;
        const opts = Array.isArray((q as Record<string, unknown>).options)
          ? ((q as Record<string, unknown>).options as ReadonlyArray<unknown>)
          : undefined;
        if ((type === 'single' || type === 'multi') && opts) {
          const set = new Set<string>();
          for (const opt of opts) {
            const id = (opt as Record<string, unknown>).id;
            if (typeof id === 'string') {
              set.add(id);
            }
          }
          optionIds = set;
        }
        questionById[q.id] = { type, subtype, optionIds };
      }
    }
  }

  // Minimal structural schemas to avoid circular imports
  const LocalAICheckSchema = z.object({
    questionId: z.string(),
    prompt: z.string(),
    model: z.string(),
  });
  const LocalEligibilityRuleSchema = z.object({
    questionId: z.string(),
    op: z.enum(['=', '!=', '>', '>=', '<', '<=', 'in', 'contains']),
    value: z.union([z.string(), z.number(), z.array(z.string())]),
  });

  // aiChecks
  const aiChecks = Array.isArray(elig.aiChecks) ? elig.aiChecks : [];
  aiChecks.forEach((chk, idx) => {
    const parsed = LocalAICheckSchema.safeParse(chk);
    if (!parsed.success) return; // structural issues already reported elsewhere
    const q = questionById[parsed.data.questionId];
    if (!q) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['L', 'eligibility', 'aiChecks', idx, 'questionId'],
        message: `'${parsed.data.questionId}' does not exist in Q`,
      });
      return;
    }
    if (q.type !== 'shortText') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['L', 'eligibility', 'aiChecks', idx, 'questionId'],
        message: 'must reference a shortText question',
      });
    }
  });

  // rules
  const rules = Array.isArray(elig.rules) ? elig.rules : [];
  rules.forEach((rule, rIdx) => {
    const rParsed = LocalEligibilityRuleSchema.safeParse(rule);
    if (!rParsed.success) return;
    const r = rParsed.data;
    const q = questionById[r.questionId];
    if (!q) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['L', 'eligibility', 'rules', rIdx, 'questionId'],
        message: `'${r.questionId}' does not exist in Q`,
      });
      return;
    }
    const qt = typeof q.type === 'string' ? q.type : undefined;
    const qType =
      qt === 'single' || qt === 'multi' || qt === 'likert' || qt === 'shortText'
        ? qt
        : undefined;
    const qSubtype = q.subtype as undefined | 'text' | 'number';

    if (r.op === 'in') {
      if (!(qType === 'single' || qType === 'multi')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['L', 'eligibility', 'rules', rIdx],
          message: "'in' is only allowed for single/multi questions",
        });
      }
      if (!Array.isArray(r.value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['L', 'eligibility', 'rules', rIdx, 'value'],
          message: "must be an array of non-empty strings for operator 'in'",
        });
      } else {
        if (r.value.length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['L', 'eligibility', 'rules', rIdx, 'value'],
            message: "must not be empty for operator 'in'",
          });
        }
        const optSet = questionById[r.questionId]?.optionIds;
        for (let k = 0; k < r.value.length; k++) {
          const v = r.value[k];
          if (!(typeof v === 'string' && /\S/.test(v))) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['L', 'eligibility', 'rules', rIdx, 'value', k],
              message: 'must be a non-empty string',
            });
            continue;
          }
          if (optSet && !optSet.has(v)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['L', 'eligibility', 'rules', rIdx, 'value', k],
              message: `'${v}' is not a valid option id for question '${r.questionId}'`,
            });
          }
        }
      }
    }

    if (r.op === 'contains') {
      if (!(qType === 'shortText' && qSubtype === 'text')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['L', 'eligibility', 'rules', rIdx],
          message: "'contains' is only allowed for shortText(text) questions",
        });
      }
      if (!(typeof r.value === 'string' && /\S/.test(r.value))) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['L', 'eligibility', 'rules', rIdx, 'value'],
          message: "must be a non-empty string for operator 'contains'",
        });
      }
    }

    if (['>', '>=', '<', '<='].includes(r.op)) {
      const isLikert = qType === 'likert';
      const isNumericShort = qType === 'shortText' && qSubtype === 'number';
      if (!(isLikert || isNumericShort)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['L', 'eligibility', 'rules', rIdx],
          message: `numeric operator '${r.op}' requires likert or shortText(number) question`,
        });
      }
      if (typeof r.value !== 'number') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['L', 'eligibility', 'rules', rIdx, 'value'],
          message: `must be a number for operator '${r.op}'`,
        });
      }
    }
  });
}
