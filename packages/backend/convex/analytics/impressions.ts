import type { Id } from '../_generated/dataModel';
import type { QueryCtx } from '../_generated/server';

export async function countImpressionsForQuizInRange(
  ctx: QueryCtx,
  quizId: Id<'quizzes'>,
  rangeStartUtc: number,
  rangeEndUtcExclusive: number
): Promise<number> {
  const rows = await ctx.db
    .query('quizImpressions')
    .withIndex('by_quiz', q =>
      q
        .eq('quizId', quizId)
        .gte('_creationTime', rangeStartUtc)
        .lt('_creationTime', rangeEndUtcExclusive)
    )
    .collect();
  return rows.length;
}

export async function countAllTimeImpressionsForQuiz(
  ctx: QueryCtx,
  quizId: Id<'quizzes'>
): Promise<number> {
  const rows = await ctx.db
    .query('quizImpressions')
    .withIndex('by_quiz', q => q.eq('quizId', quizId))
    .collect();
  return rows.length;
}

export async function aggregateImpressionsForQuizzesInRange(
  ctx: QueryCtx,
  quizIds: Array<Id<'quizzes'>>,
  rangeStartUtc: number,
  rangeEndUtcExclusive: number
): Promise<number> {
  let total = 0;
  for (const quizId of quizIds) {
    total += await countImpressionsForQuizInRange(ctx, quizId, rangeStartUtc, rangeEndUtcExclusive);
  }
  return total;
}
