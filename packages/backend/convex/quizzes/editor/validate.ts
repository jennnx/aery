import type { Id } from '../../_generated/dataModel';
import type { ActionCtx, MutationCtx } from '../../_generated/server';
import { getQuestionById, loadDraftForContext } from './lib';
import type { PageEditPlan, QuestionPlan, WelcomePlan } from './types';

type SimOk = { ok: true; normalizedPlan: PageEditPlan };
type SimErr = { ok: false; code: string; message?: string };
export type SimResult = SimOk | SimErr;

export async function simulatePageEditPlan(
  ctx: MutationCtx | ActionCtx,
  quizId: Id<'quizzes'>,
  plan: PageEditPlan
): Promise<SimResult> {
  const draft = await loadDraftForContext(ctx, quizId);
  if (plan.kind === 'welcome') {
    return simulateWelcomePlan(plan);
  }
  const q = getQuestionById(draft, plan.questionId);
  if (!q) return { ok: false, code: 'NOT_FOUND', message: 'Question not found' };
  const options = q.type === 'single' || q.type === 'multi' ? (q.options ?? []) : [];
  return simulateQuestionPlan(plan, options);
}

function simulateWelcomePlan(plan: { kind: 'welcome'; changes: WelcomePlan }): SimResult {
  // Nothing structural to validate for v1 beyond types
  return { ok: true, normalizedPlan: plan };
}

function simulateQuestionPlan(
  plan: { kind: 'question'; questionId: string; changes: QuestionPlan },
  currentOptions: Array<{ label?: string }>
): SimResult {
  const changes = plan.changes ?? {};

  // Simulate options ops to check indices
  let optionCount = Array.isArray(currentOptions) ? currentOptions.length : 0;
  if (changes.options && changes.options.length > 0) {
    for (const op of changes.options) {
      if (op.op === 'set') {
        if (op.index < 0 || op.index >= optionCount)
          return { ok: false, code: 'OUT_OF_BOUNDS', message: 'set index' };
      } else if (op.op === 'insert') {
        if (op.index < 0 || op.index > optionCount)
          return { ok: false, code: 'OUT_OF_BOUNDS', message: 'insert index' };
        optionCount += 1;
      } else if (op.op === 'remove') {
        if (op.index < 0 || op.index >= optionCount)
          return { ok: false, code: 'OUT_OF_BOUNDS', message: 'remove index' };
        optionCount -= 1;
      }
    }
  }

  // Validate type-specific constraints
  if (changes.multi) {
    const min = changes.multi.minSelections ?? 0;
    const max = changes.multi.maxSelections ?? min;
    if (min < 0 || max < 0 || min > max)
      return { ok: false, code: 'INVALID_RANGE', message: 'multi min/max' };
    if (optionCount >= 0 && max > optionCount)
      return { ok: false, code: 'INVALID_RANGE', message: 'max > options' };
  }

  if (changes.likert) {
    const min = changes.likert.min ?? 1;
    const max = changes.likert.max ?? min;
    if (min < 1 || max < 1 || min > max || max > 9)
      return { ok: false, code: 'INVALID_RANGE', message: 'likert 1..9' };
  }

  if (changes.text) {
    const min = changes.text.minLength ?? 0;
    const max = changes.text.maxLength ?? min;
    if (min < 0 || max < 0 || min > max)
      return { ok: false, code: 'INVALID_RANGE', message: 'text len' };
  }

  if (changes.number) {
    const min = changes.number.minValue ?? Number.NEGATIVE_INFINITY;
    const max = changes.number.maxValue ?? Number.POSITIVE_INFINITY;
    if (min > max) return { ok: false, code: 'INVALID_RANGE', message: 'number min>max' };
  }

  return { ok: true, normalizedPlan: plan };
}
