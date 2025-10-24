import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { FREEBIES } from './config';
import type { ConsumeArgs } from './types';

type DbCtx = QueryCtx | MutationCtx;

/**
 * Get the current billing period for a user
 *
 * @param ctx - Database context
 * @param userId - Workos User ID
 * @returns Object with start and end timestamps in milliseconds
 * @throws Error if user not found or billing period not configured
 */
export async function getCurrentPeriod(
  ctx: DbCtx,
  userId: string
): Promise<{ start: number; end: number }> {
  const user = await ctx.db
    .query('users')
    .withIndex('by_workos_user_id', q => q.eq('workosUserId', userId))
    .first();

  if (!user) {
    throw new Error('User not found');
  }

  if (!user.currentPeriodStart || !user.currentPeriodEnd) {
    throw new Error('User billing period not configured');
  }

  return {
    start: user.currentPeriodStart,
    end: user.currentPeriodEnd,
  };
}

/**
 * Get PST calendar week range (Monday 00:00 PST to next Monday 00:00 PST)
 *
 * @param nowMs - Current timestamp in milliseconds
 * @returns Object with weekStart and weekEnd timestamps in milliseconds
 */
export function getPstWeekRange(nowMs: number): { weekStart: number; weekEnd: number } {
  // Helper function to get the UTC timestamp for a specific date/time in PST/PDT
  function getPstMidnight(year: number, month: number, day: number): number {
    // Try both offsets and pick the one that results in midnight PST
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T00:00:00`;

    // Test PST offset (-08:00)
    const pstDate = new Date(`${dateStr}-08:00`);
    const pdtDate = new Date(`${dateStr}-07:00`);

    // Check which one is actually midnight in America/Los_Angeles timezone
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Los_Angeles',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    const pstFormatted = formatter.format(pstDate);
    const pdtFormatted = formatter.format(pdtDate);

    // Return whichever gives us midnight (00:00)
    if (pstFormatted === '00:00') {
      return pstDate.getTime();
    }
    if (pdtFormatted === '00:00') {
      return pdtDate.getTime();
    }

    // Fallback to PST offset
    return pstDate.getTime();
  }

  // Convert timestamp to PST/PDT date components
  const date = new Date(nowMs);

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
  });

  const parts = formatter.formatToParts(date);
  const _year = Number.parseInt(parts.find(p => p.type === 'year')?.value ?? '0', 10);
  const _month = Number.parseInt(parts.find(p => p.type === 'month')?.value ?? '1', 10);
  const _day = Number.parseInt(parts.find(p => p.type === 'day')?.value ?? '1', 10);
  const weekdayName = parts.find(p => p.type === 'weekday')?.value ?? 'Mon';

  // Map weekday name to number (0 = Sunday, 1 = Monday, ...)
  const dayOfWeekMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const dayOfWeek = dayOfWeekMap[weekdayName] ?? 0;

  // Calculate how many days to go back to Monday
  const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

  // Calculate Monday's date by going back the appropriate number of days
  const mondayMs = nowMs - daysToMonday * 24 * 60 * 60 * 1000;
  const mondayDate = new Date(mondayMs);

  // Get Monday's date in PST timezone
  const mondayParts = formatter.formatToParts(mondayDate);
  const mondayYear = Number.parseInt(mondayParts.find(p => p.type === 'year')?.value ?? '0', 10);
  const mondayMonth = Number.parseInt(mondayParts.find(p => p.type === 'month')?.value ?? '1', 10);
  const mondayDay = Number.parseInt(mondayParts.find(p => p.type === 'day')?.value ?? '1', 10);

  // Get Monday at midnight in PST
  const weekStartMs = getPstMidnight(mondayYear, mondayMonth, mondayDay);

  // Calculate next Monday's date (7 days later) by using Date arithmetic
  // This correctly handles months and DST transitions
  const mondayDateObj = new Date(mondayYear, mondayMonth - 1, mondayDay);
  mondayDateObj.setDate(mondayDateObj.getDate() + 7);

  const nextYear = mondayDateObj.getFullYear();
  const nextMonth = mondayDateObj.getMonth() + 1; // Convert back to 1-indexed
  const nextDay = mondayDateObj.getDate();

  // Get next Monday at midnight in PST (handles DST transition)
  const weekEndMs = getPstMidnight(nextYear, nextMonth, nextDay);

  return {
    weekStart: weekStartMs,
    weekEnd: weekEndMs,
  };
}

/**
 * Check if watermark freebie should be applied for a LEAD_CAPTURED event
 *
 * Watermark freebies apply when:
 * 1. Event is LEAD_CAPTURED
 * 2. Quiz's active release has displayAeryLogo enabled
 * 3. Fewer than 100 free LEAD_CAPTURED events exist for this quiz (lifetime)
 *
 * @param ctx - Database context
 * @param event - The consume event arguments
 * @returns true if watermark freebie should be applied, false otherwise
 */
export async function shouldApplyWatermarkFreebie(
  ctx: DbCtx,
  event: ConsumeArgs
): Promise<boolean> {
  // Only applies to LEAD_CAPTURED events
  if (event.eventType !== 'LEAD_CAPTURED') {
    return false;
  }

  // Get quiz and check if active release has watermark enabled
  const quiz = await ctx.db.get(event.quizId);
  if (!quiz?.activeReleaseId) {
    return false;
  }

  const release = await ctx.db.get(quiz.activeReleaseId);
  const displayAeryLogo = release?.payload?.C?.displayAeryLogo;

  if (displayAeryLogo !== true) {
    return false;
  }

  // Count free LEAD_CAPTURED events for this quiz (lifetime)
  const freeLeadCapturesForQuiz = await ctx.db
    .query('usageEvents')
    .withIndex('by_quiz_and_type_and_free', q =>
      q.eq('quizId', event.quizId).eq('eventType', 'LEAD_CAPTURED').eq('isFree', true)
    )
    .collect();

  // Apply freebie if under 100 lifetime free leads
  return freeLeadCapturesForQuiz.length < FREEBIES.WATERMARK_LIFETIME_FREE_LEADS;
}

/**
 * Check if weekly preview freebie should be applied for a PREVIEW_RESULT event
 *
 * Weekly preview freebies apply when:
 * 1. Event is PREVIEW_RESULT
 * 2. Fewer than 30 total PREVIEW_RESULT events exist for this user in the current PST week
 *
 * Note: We count ALL previews (both free and paid) to prevent the bug where someone
 * could get charged on their 21st preview if they somehow had 20 prior previews.
 *
 * @param ctx - Database context
 * @param event - The consume event arguments
 * @returns true if weekly preview freebie should be applied, false otherwise
 */
export async function shouldApplyWeeklyPreviewFreebie(
  ctx: DbCtx,
  event: ConsumeArgs
): Promise<boolean> {
  // Only applies to PREVIEW_RESULT events
  if (event.eventType !== 'PREVIEW_RESULT') {
    return false;
  }

  // Get current PST week range
  const { weekStart, weekEnd } = getPstWeekRange(Date.now());

  // Get all events for this user
  const previewsThisWeek = (
    await ctx.db
      .query('usageEvents')
      .withIndex('by_user_and_type', q =>
        q
          .eq('userId', event.userId)
          .eq('eventType', 'PREVIEW_RESULT')
          .gte('_creationTime', weekStart)
          .lt('_creationTime', weekEnd)
      )
      .collect()
  ).length;

  // Apply freebie if under 30 total previews this week
  return previewsThisWeek < FREEBIES.WEEKLY_FREE_PREVIEWS;
}
