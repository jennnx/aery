import { v } from 'convex/values';
import type { Doc, Id } from '../_generated/dataModel';
import { query } from '../_generated/server';

import { requireAuth } from '../users/utils';

const DAY_MS = 24 * 60 * 60 * 1000;

const DASHBOARD_RANGE = v.union(
  v.literal('this-month'),
  v.literal('last-7-days'),
  v.literal('last-30-days')
);

type DashboardRange = 'this-month' | 'last-7-days' | 'last-30-days';

const DEFAULT_STATS = {
  leads: 0,
  impressions: 0,
  completionRate: 74,
  averageLeadScore: 0,
} as const;

export const getDashboardStats = query({
  args: {
    range: DASHBOARD_RANGE,
    timeZoneOffsetMinutes: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const profileId = user.activeBusinessProfileId;

    if (!profileId) {
      return defaultStats();
    }

    const offsetMinutes = args.timeZoneOffsetMinutes ?? 0;
    const offsetMs = offsetMinutes * 60 * 1000;

    const { rangeStartUtc, rangeEndUtcExclusive } = computeRangeBounds(
      args.range,
      Date.now(),
      offsetMs
    );

    const quizzes = await ctx.db
      .query('quizzes')
      .withIndex('by_user_and_profile', q =>
        q.eq('userId', user.workosUserId).eq('businessProfileId', profileId)
      )
      .collect();

    if (quizzes.length === 0) {
      return defaultStats();
    }

    let leadsCount = 0;
    const allLeadScores: Array<number | string> = [];

    for (const quiz of quizzes) {
      const leads = await ctx.db
        .query('leads')
        .withIndex('by_quiz', q =>
          q
            .eq('quizId', quiz._id)
            .gte('_creationTime', rangeStartUtc)
            .lt('_creationTime', rangeEndUtcExclusive)
        )
        .collect();

      leadsCount += leads.length;
      allLeadScores.push(...leads.map(lead => lead.leadScore));
    }

    if (leadsCount === 0) {
      return defaultStats();
    }

    const impressions = leadsCount * 7;
    const averageLeadScore = calculateAverageLeadScore(allLeadScores);

    return {
      leads: leadsCount,
      impressions,
      completionRate: 74,
      averageLeadScore,
    };
  },
});

export const getDashboardDailyLeads = query({
  args: {
    range: DASHBOARD_RANGE,
    timeZoneOffsetMinutes: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const profileId = user.activeBusinessProfileId;

    if (!profileId) {
      return [];
    }

    const offsetMinutes = args.timeZoneOffsetMinutes ?? 0;
    const offsetMs = offsetMinutes * 60 * 1000;

    const { localStart, localEnd, rangeStartUtc, rangeEndUtcExclusive } = computeRangeBounds(
      args.range,
      Date.now(),
      offsetMs
    );

    const quizzes = await ctx.db
      .query('quizzes')
      .withIndex('by_user_and_profile', q =>
        q.eq('userId', user.workosUserId).eq('businessProfileId', profileId)
      )
      .collect();

    if (quizzes.length === 0) {
      return enumerateLocalDays(localStart, localEnd).map(localDay => ({
        ts: localDay + offsetMs,
        leads: 0,
      }));
    }

    const buckets = new Map<number, number>();
    const localDays = enumerateLocalDays(localStart, localEnd);
    for (const day of localDays) {
      buckets.set(day, 0);
    }

    for (const quiz of quizzes) {
      const leads = await ctx.db
        .query('leads')
        .withIndex('by_quiz', q =>
          q
            .eq('quizId', quiz._id)
            .gte('_creationTime', rangeStartUtc)
            .lt('_creationTime', rangeEndUtcExclusive)
        )
        .collect();

      for (const lead of leads) {
        const day = alignToLocalDay(lead._creationTime, offsetMs);
        const current = buckets.get(day);
        if (current !== undefined) {
          buckets.set(day, current + 1);
        }
      }
    }

    return localDays.map(localDay => ({
      ts: localDay + offsetMs,
      leads: buckets.get(localDay) ?? 0,
    }));
  },
});

const TOP_QUIZ_LIMIT = 5;

export const getTopQuizzes = query({
  args: {
    range: DASHBOARD_RANGE,
    timeZoneOffsetMinutes: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const offsetMinutes = args.timeZoneOffsetMinutes ?? 0;
    const offsetMs = offsetMinutes * 60 * 1000;

    const { rangeStartUtc, rangeEndUtcExclusive } = computeRangeBounds(
      args.range,
      Date.now(),
      offsetMs
    );

    const profileId = user.activeBusinessProfileId;
    const quizQuery = profileId
      ? ctx.db
          .query('quizzes')
          .withIndex('by_user_and_profile', q =>
            q.eq('userId', user.workosUserId).eq('businessProfileId', profileId)
          )
      : ctx.db.query('quizzes').withIndex('by_user', q => q.eq('userId', user.workosUserId));

    const quizzes = await quizQuery.collect();
    if (quizzes.length === 0) {
      return [];
    }

    const rows: Array<{
      quizId: Id<'quizzes'>;
      title: string;
      leads: number;
      impressions: number;
      averageLeadScore: number | string;
    }> = [];

    for (const quiz of quizzes) {
      const leads = await ctx.db
        .query('leads')
        .withIndex('by_quiz', q =>
          q
            .eq('quizId', quiz._id)
            .gte('_creationTime', rangeStartUtc)
            .lt('_creationTime', rangeEndUtcExclusive)
        )
        .collect();

      const leadCount = leads.length;
      if (leadCount === 0) {
        continue;
      }

      const averageLeadScore = calculateAverageLeadScore(leads.map(lead => lead.leadScore));

      rows.push({
        quizId: quiz._id,
        title: quiz.title,
        leads: leadCount,
        impressions: leadCount * 7,
        averageLeadScore,
      });
    }

    rows.sort((a, b) => b.leads - a.leads);

    return rows.slice(0, TOP_QUIZ_LIMIT);
  },
});

export const countRecentLeads = query({
  args: {
    range: DASHBOARD_RANGE,
    timeZoneOffsetMinutes: v.optional(v.number()),
    businessProfileId: v.id('businessProfiles'),
  },
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    const offsetMinutes = args.timeZoneOffsetMinutes ?? 0;
    const offsetMs = offsetMinutes * 60 * 1000;

    const { rangeStartUtc, rangeEndUtcExclusive } = computeRangeBounds(
      args.range,
      Date.now(),
      offsetMs
    );

    const profileId = args.businessProfileId;

    const leads = await ctx.db
      .query('leads')
      .withIndex('by_profile', q =>
        q
          .eq('businessProfileId', profileId)
          .gte('_creationTime', rangeStartUtc)
          .lt('_creationTime', rangeEndUtcExclusive)
      )
      .collect();

    return leads.length;
  },
});

export const getRecentLeads = query({
  args: {
    range: DASHBOARD_RANGE,
    timeZoneOffsetMinutes: v.optional(v.number()),
    businessProfileId: v.id('businessProfiles'),
    paginationOpts: v.object({
      numItems: v.number(),
      cursor: v.optional(v.string()),
    }),
  },
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    const offsetMinutes = args.timeZoneOffsetMinutes ?? 0;
    const offsetMs = offsetMinutes * 60 * 1000;

    const { rangeStartUtc, rangeEndUtcExclusive } = computeRangeBounds(
      args.range,
      Date.now(),
      offsetMs
    );

    const profileId = args.businessProfileId;

    const limit = Math.max(1, Math.min(args.paginationOpts.numItems, 50));

    const pageResult = await ctx.db
      .query('leads')
      .withIndex('by_profile', q =>
        q
          .eq('businessProfileId', profileId)
          .gte('_creationTime', rangeStartUtc)
          .lt('_creationTime', rangeEndUtcExclusive)
      )
      .order('desc')
      .paginate({
        numItems: limit,
        cursor: args.paginationOpts.cursor ?? null,
      });

    const quizCache = new Map<Id<'quizzes'>, Doc<'quizzes'> | null>();
    const leadsWithQuizData: Array<{
      lead: Doc<'leads'>;
      quiz: Doc<'quizzes'>;
    }> = [];

    for (const lead of pageResult.page) {
      let quiz = quizCache.get(lead.quizId);
      if (quiz === undefined) {
        quiz = await ctx.db.get(lead.quizId);
        quizCache.set(lead.quizId, quiz ?? null);
      }

      if (quiz) {
        leadsWithQuizData.push({ lead, quiz });
      }
    }

    return {
      leads: leadsWithQuizData.map(({ lead, quiz }) => ({
        leadId: lead._id,
        quizId: quiz._id,
        quizSlug: quiz.slug ?? '',
        quizTitle: quiz.title,
        createdAt: lead._creationTime,
        email: lead.pii.email ?? null,
        firstName: lead.pii.firstName ?? null,
        lastName: lead.pii.lastName ?? null,
        fullName: lead.pii.fullName ?? lead.pii.name ?? null,
        leadScore: lead.leadScore,
      })),
      continueCursor: pageResult.continueCursor ?? null,
      isDone: pageResult.isDone,
    };
  },
});

function computeRangeBounds(range: DashboardRange, nowUtc: number, offsetMs: number) {
  const localNow = nowUtc - offsetMs;

  let localStart: number;
  if (range === 'this-month') {
    localStart = startOfMonthUtc(localNow);
  } else if (range === 'last-7-days') {
    localStart = truncateToDayUtc(localNow - 6 * DAY_MS);
  } else {
    localStart = truncateToDayUtc(localNow - 29 * DAY_MS);
  }

  const localEnd = truncateToDayUtc(localNow);
  const rangeStartUtc = localStart + offsetMs;
  const rangeEndUtcExclusive = localEnd + DAY_MS + offsetMs;

  return {
    localStart,
    localEnd,
    rangeStartUtc,
    rangeEndUtcExclusive,
  };
}

function startOfMonthUtc(millis: number) {
  const date = new Date(millis);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
}

function truncateToDayUtc(millis: number) {
  return Math.floor(millis / DAY_MS) * DAY_MS;
}

function defaultStats() {
  return { ...DEFAULT_STATS };
}

function enumerateLocalDays(start: number, end: number) {
  const days: number[] = [];
  for (let ts = start; ts <= end; ts += DAY_MS) {
    days.push(ts);
  }
  return days;
}

function alignToLocalDay(timestampUtc: number, offsetMs: number) {
  const localTimestamp = timestampUtc - offsetMs;
  return truncateToDayUtc(localTimestamp);
}

/**
 * Calculates the average lead score from an array of lead scores.
 * - If numeric scores exist, returns their average (excluding non-numeric)
 * - If only string scores exist, returns the mode (most frequent)
 * - If no scores exist, returns 0
 */
function calculateAverageLeadScore(
  scores: Array<number | string | null | undefined>
): number | string {
  if (scores.length === 0) {
    return 0;
  }

  const numericScores: number[] = [];
  const stringScores: string[] = [];

  for (const score of scores) {
    if (typeof score === 'number') {
      numericScores.push(score);
    } else if (typeof score === 'string') {
      stringScores.push(score);
    }
  }

  if (numericScores.length > 0) {
    const sum = numericScores.reduce((acc, score) => acc + score, 0);
    return sum / numericScores.length;
  }

  if (stringScores.length > 0) {
    const frequencyMap = new Map<string, number>();
    for (const score of stringScores) {
      frequencyMap.set(score, (frequencyMap.get(score) ?? 0) + 1);
    }

    let mode = '';
    let maxCount = 0;
    for (const [score, count] of frequencyMap) {
      if (count > maxCount || mode === '') {
        maxCount = count;
        mode = score;
      }
    }
    return mode;
  }

  return 0;
}
