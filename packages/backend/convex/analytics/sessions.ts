import type { Id } from '../_generated/dataModel';
import type { QueryCtx } from '../_generated/server';

/**
 * Count session impressions for a quiz within a UTC range using the creation timestamp.
 */
export async function countImpressionsForQuizInRange(
  ctx: QueryCtx,
  quizId: Id<'quizzes'>,
  rangeStartUtc: number,
  rangeEndUtcExclusive: number
): Promise<number> {
  const sessions = await ctx.db
    .query('quizSessions')
    .withIndex('by_quiz', q =>
      q
        .eq('quizId', quizId)
        .gte('_creationTime', rangeStartUtc)
        .lt('_creationTime', rangeEndUtcExclusive)
    )
    .collect();
  return sessions.length;
}

/**
 * Count session starts for a quiz within a UTC range using the startedAt field.
 */
export async function countStartsForQuizInRange(
  ctx: QueryCtx,
  quizId: Id<'quizzes'>,
  rangeStartUtc: number,
  rangeEndUtcExclusive: number
): Promise<number> {
  const sessions = await ctx.db
    .query('quizSessions')
    .withIndex('by_quiz_and_started', q =>
      q.eq('quizId', quizId).gte('startedAt', rangeStartUtc).lt('startedAt', rangeEndUtcExclusive)
    )
    .collect();
  return sessions.length;
}

/**
 * Count session completions for a quiz within a UTC range using the completedAt field.
 */
export async function countCompletionsForQuizInRange(
  ctx: QueryCtx,
  quizId: Id<'quizzes'>,
  rangeStartUtc: number,
  rangeEndUtcExclusive: number
): Promise<number> {
  const sessions = await ctx.db
    .query('quizSessions')
    .withIndex('by_quiz_and_completed', q =>
      q
        .eq('quizId', quizId)
        .gte('completedAt', rangeStartUtc)
        .lt('completedAt', rangeEndUtcExclusive)
    )
    .collect();
  return sessions.length;
}

/**
 * Compute the average completion time in milliseconds for a quiz across all sessions
 * that have both startedAt and completedAt.
 */
export async function averageCompletionMsForQuizAllTime(
  ctx: QueryCtx,
  quizId: Id<'quizzes'>
): Promise<number> {
  const sessions = await ctx.db
    .query('quizSessions')
    .withIndex('by_quiz', q => q.eq('quizId', quizId))
    .collect();

  let total = 0;
  let count = 0;
  for (const s of sessions) {
    const start = s.startedAt;
    const end = s.completedAt;
    if (typeof start === 'number' && typeof end === 'number' && end >= start) {
      total += end - start;
      count += 1;
    }
  }
  if (count === 0) return 0;
  return Math.floor(total / count);
}

/**
 * Count all-time impressions for a quiz.
 */
export async function countAllTimeImpressionsForQuiz(
  ctx: QueryCtx,
  quizId: Id<'quizzes'>
): Promise<number> {
  const sessions = await ctx.db
    .query('quizSessions')
    .withIndex('by_quiz', q => q.eq('quizId', quizId))
    .collect();
  return sessions.length;
}

/**
 * Aggregate session totals across several quizzes in a range.
 */
export async function aggregateSessionsForQuizzesInRange(
  ctx: QueryCtx,
  quizIds: Array<Id<'quizzes'>>,
  rangeStartUtc: number,
  rangeEndUtcExclusive: number
): Promise<{ impressions: number; starts: number; completions: number }> {
  let impressions = 0;
  let starts = 0;
  let completions = 0;
  for (const quizId of quizIds) {
    const [i, s, c] = await Promise.all([
      countImpressionsForQuizInRange(ctx, quizId, rangeStartUtc, rangeEndUtcExclusive),
      countStartsForQuizInRange(ctx, quizId, rangeStartUtc, rangeEndUtcExclusive),
      countCompletionsForQuizInRange(ctx, quizId, rangeStartUtc, rangeEndUtcExclusive),
    ]);
    impressions += i;
    starts += s;
    completions += c;
  }
  return { impressions, starts, completions };
}
