import { query } from '../_generated/server';
import { v } from 'convex/values';
import { requireAuth } from '../users/utils';
import type { Id } from '../_generated/dataModel';

type DashboardRange = '7d' | '30d' | 'mtd' | 'qtd';

const METRIC_POINT = v.object({
  ts: v.number(),
  value: v.number(),
});

const METRIC_SUMMARY = v.object({
  value: v.number(),
  delta: v.number(),
  series: v.array(METRIC_POINT),
});

const RANGE_LITERAL = v.union(
  v.literal('7d'),
  v.literal('30d'),
  v.literal('mtd'),
  v.literal('qtd')
);

const PLAN_LIMITS: Record<'launch' | 'pro' | 'scale', number> = {
  launch: 100,
  pro: 500,
  scale: 3000,
};

const DAY_MS = 24 * 60 * 60 * 1000;

export const getDashboardOverview = query({
  args: {
    range: RANGE_LITERAL,
  },
  returns: v.object({
    range: v.object({
      key: RANGE_LITERAL,
      start: v.number(),
      end: v.number(),
      previousStart: v.number(),
      previousEnd: v.number(),
    }),
    metrics: v.object({
      leads: METRIC_SUMMARY,
      starts: METRIC_SUMMARY,
      completionRate: METRIC_SUMMARY,
      qualifiedPct: METRIC_SUMMARY,
    }),
    dailyLeads: v.array(METRIC_POINT),
    leads: v.array(
      v.object({
        id: v.id('leads'),
        createdAt: v.number(),
        email: v.optional(v.string()),
        name: v.optional(v.string()),
        firstName: v.optional(v.string()),
        lastName: v.optional(v.string()),
        fullName: v.optional(v.string()),
        marketingConsent: v.boolean(),
        quizId: v.id('quizzes'),
        quizTitle: v.string(),
        submissionId: v.id('submissions'),
        releaseId: v.id('quizReleases'),
        metrics: v.optional(
          v.object({
            startedAt: v.number(),
            completedAt: v.number(),
            durationMs: v.number(),
            nQuestionsAnswered: v.number(),
          })
        ),
      })
    ),
    plan: v.object({
      tier: v.union(
        v.literal('launch'),
        v.literal('pro'),
        v.literal('scale'),
        v.null()
      ),
      leadLimit: v.union(v.number(), v.null()),
      currentPeriodEnd: v.union(v.number(), v.null()),
    }),
  }),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const userDoc = await ctx.db.get(user.convexUserId);

    const planTier =
      (userDoc?.planTier as 'launch' | 'pro' | 'scale' | undefined) ?? null;
    const planLimit = planTier ? PLAN_LIMITS[planTier] : null;
    const currentPeriodEnd = userDoc?.currentPeriodEnd ?? null;

    const now = Date.now();
    const { start, end, previousStart, previousEnd } = computeRangeBounds(
      args.range,
      now
    );

    const empty = makeEmptyResponse({
      rangeKey: args.range,
      start,
      end,
      previousStart,
      previousEnd,
      planTier,
      planLimit,
      currentPeriodEnd,
    });

    const profileId = user.activeBusinessProfileId;
    if (!profileId) {
      return empty;
    }

    const quizzes = await ctx.db
      .query('quizzes')
      .withIndex('by_user_and_profile', q =>
        q.eq('userId', user.workosUserId).eq('businessProfileId', profileId)
      )
      .collect();

    if (quizzes.length === 0) {
      return empty;
    }

    const quizTitleMap = new Map<Id<'quizzes'>, string>(
      quizzes.map(q => [q._id, q.title])
    );

    const dayBuckets = initialiseDayBuckets(start, end);

    let previousLeadCount = 0;
    let previousQualifiedCount = 0;
    let previousStartsCount = 0;
    let previousCompletionsCount = 0;

    const leads: Array<{
      id: Id<'leads'>;
      createdAt: number;
      email?: string;
      name?: string;
      firstName?: string;
      lastName?: string;
      fullName?: string;
      marketingConsent: boolean;
      quizId: Id<'quizzes'>;
      quizTitle: string;
      submissionId: Id<'submissions'>;
      releaseId: Id<'quizReleases'>;
      metrics?: {
        startedAt: number;
        completedAt: number;
        durationMs: number;
        nQuestionsAnswered: number;
      };
    }> = [];

    let startsCount = 0;
    let completionsCount = 0;
    let qualifiedCount = 0;

    for (const quiz of quizzes) {
      const currentLeads = await ctx.db
        .query('leads')
        .withIndex('by_quiz_and_created_at', q =>
          q.eq('quizId', quiz._id).gte('createdAt', start)
        )
        .collect();

      const currentSubmissions = await ctx.db
        .query('submissions')
        .withIndex('by_quiz_and_created_at', q =>
          q.eq('quizId', quiz._id).gte('createdAt', start)
        )
        .collect();

      const submissionMap = new Map(
        currentSubmissions.map(submission => [submission._id, submission])
      );

      for (const submission of currentSubmissions) {
        if (submission.createdAt > end) continue;
        const day = startOfDay(submission.createdAt);
        const bucket = dayBuckets.get(day);
        if (bucket) {
          bucket.starts += 1;
          startsCount += 1;
          if (submission.metrics.completedAt > 0) {
            bucket.completions += 1;
            completionsCount += 1;
          }
        }
      }

      for (const lead of currentLeads) {
        if (lead.createdAt > end) continue;
        const submission = submissionMap.get(lead.submissionId);
        const day = startOfDay(lead.createdAt);
        const bucket = dayBuckets.get(day);
        if (bucket) {
          bucket.leads += 1;
          if (lead.marketingConsent) {
            bucket.qualified += 1;
          }
        }

        if (lead.marketingConsent) {
          qualifiedCount += 1;
        }

        leads.push({
          id: lead._id,
          createdAt: lead.createdAt,
          email: lead.email ?? undefined,
          name: lead.name ?? undefined,
          firstName: lead.firstName ?? undefined,
          lastName: lead.lastName ?? undefined,
          fullName: lead.fullName ?? undefined,
          marketingConsent: lead.marketingConsent,
          quizId: lead.quizId,
          quizTitle: quizTitleMap.get(lead.quizId) ?? 'Untitled quiz',
          submissionId: lead.submissionId,
          releaseId: lead.releaseId,
          metrics: submission?.metrics,
        });
      }

      const previousLeads = await ctx.db
        .query('leads')
        .withIndex('by_quiz_and_created_at', q =>
          q
            .eq('quizId', quiz._id)
            .gte('createdAt', previousStart)
            .lt('createdAt', start)
        )
        .collect();

      previousLeadCount += previousLeads.length;
      previousQualifiedCount += previousLeads.filter(
        l => l.marketingConsent
      ).length;

      const previousSubmissions = await ctx.db
        .query('submissions')
        .withIndex('by_quiz_and_created_at', q =>
          q
            .eq('quizId', quiz._id)
            .gte('createdAt', previousStart)
            .lt('createdAt', start)
        )
        .collect();

      previousStartsCount += previousSubmissions.length;
      previousCompletionsCount += previousSubmissions.filter(
        submission => submission.metrics.completedAt > 0
      ).length;
    }

    leads.sort((a, b) => b.createdAt - a.createdAt);

    const daySeries = Array.from(dayBuckets.entries()).sort(
      (a, b) => a[0] - b[0]
    );

    const {
      leadsSeries,
      startsSeries,
      completionRateSeries,
      qualifiedPctSeries,
      dailyLeads,
    } = buildSeries(daySeries);

    const completionRateValue = computeRate(completionsCount, startsCount);
    const previousCompletionRateValue = computeRate(
      previousCompletionsCount,
      previousStartsCount
    );

    const qualifiedPctValue = computeRate(qualifiedCount, leads.length);
    const previousQualifiedPctValue = computeRate(
      previousQualifiedCount,
      previousLeadCount
    );

    return {
      range: {
        key: args.range,
        start,
        end,
        previousStart,
        previousEnd,
      },
      metrics: {
        leads: {
          value: leads.length,
          delta: computeRelativeChange(leads.length, previousLeadCount),
          series: ensureSeries(leadsSeries, start),
        },
        starts: {
          value: startsCount,
          delta: computeRelativeChange(startsCount, previousStartsCount),
          series: ensureSeries(startsSeries, start),
        },
        completionRate: {
          value: completionRateValue,
          delta: computeDifference(
            completionRateValue,
            previousCompletionRateValue
          ),
          series: ensureSeries(completionRateSeries, start),
        },
        qualifiedPct: {
          value: qualifiedPctValue,
          delta: computeDifference(
            qualifiedPctValue,
            previousQualifiedPctValue
          ),
          series: ensureSeries(qualifiedPctSeries, start),
        },
      },
      dailyLeads: ensureSeries(dailyLeads, start),
      leads,
      plan: {
        tier: planTier,
        leadLimit: planLimit,
        currentPeriodEnd,
      },
    };
  },
});

function computeRangeBounds(range: DashboardRange, now: number) {
  const end = now;
  const endDate = new Date(end);

  let start: number;
  let previousStart: number;

  if (range === 'mtd') {
    const currentMonthStart = startOfMonth(endDate);
    const priorMonthStart = startOfPreviousMonth(currentMonthStart);
    start = startOfDayMillis(currentMonthStart);
    previousStart = startOfDayMillis(priorMonthStart);
  } else if (range === 'qtd') {
    const currentQuarterStart = startOfQuarter(endDate);
    const priorQuarterStart = startOfPreviousQuarter(currentQuarterStart);
    start = startOfDayMillis(currentQuarterStart);
    previousStart = startOfDayMillis(priorQuarterStart);
  } else if (range === '7d') {
    start = startOfDayMillis(end - 6 * DAY_MS);
    previousStart = startOfDayMillis(start - 7 * DAY_MS);
  } else {
    start = startOfDayMillis(end - 29 * DAY_MS);
    previousStart = startOfDayMillis(start - 30 * DAY_MS);
  }

  const previousEnd = start;
  return { start, end, previousStart, previousEnd };
}

function startOfDayMillis(dateOrMillis: number | Date) {
  const date =
    typeof dateOrMillis === 'number'
      ? new Date(dateOrMillis)
      : new Date(dateOrMillis.getTime());
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function startOfDay(dateOrMillis: number | Date) {
  return startOfDayMillis(dateOrMillis);
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function startOfPreviousMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() - 1, 1);
}

function startOfQuarter(date: Date) {
  const quarter = Math.floor(date.getMonth() / 3);
  return new Date(date.getFullYear(), quarter * 3, 1);
}

function startOfPreviousQuarter(currentQuarterStart: Date) {
  return new Date(
    currentQuarterStart.getFullYear(),
    currentQuarterStart.getMonth() - 3,
    1
  );
}

function initialiseDayBuckets(start: number, end: number) {
  const buckets = new Map<
    number,
    { leads: number; starts: number; completions: number; qualified: number }
  >();
  const startDay = startOfDay(start);
  const endDay = startOfDay(end);
  if (startDay > endDay) {
    buckets.set(startDay, {
      leads: 0,
      starts: 0,
      completions: 0,
      qualified: 0,
    });
    return buckets;
  }
  for (let day = startDay; day <= endDay; day += DAY_MS) {
    buckets.set(day, { leads: 0, starts: 0, completions: 0, qualified: 0 });
  }
  return buckets;
}

function buildSeries(
  entries: Array<
    [
      number,
      { leads: number; starts: number; completions: number; qualified: number },
    ]
  >
) {
  const leadsSeries: Array<{ ts: number; value: number }> = [];
  const startsSeries: Array<{ ts: number; value: number }> = [];
  const completionRateSeries: Array<{ ts: number; value: number }> = [];
  const qualifiedPctSeries: Array<{ ts: number; value: number }> = [];
  const dailyLeads: Array<{ ts: number; value: number }> = [];

  let runningLeads = 0;
  let runningStarts = 0;
  let runningCompletions = 0;
  let runningQualified = 0;

  for (const [ts, bucket] of entries) {
    runningLeads += bucket.leads;
    runningStarts += bucket.starts;
    runningCompletions += bucket.completions;
    runningQualified += bucket.qualified;

    leadsSeries.push({ ts, value: runningLeads });
    startsSeries.push({ ts, value: runningStarts });
    completionRateSeries.push({
      ts,
      value: computeRate(runningCompletions, runningStarts),
    });
    qualifiedPctSeries.push({
      ts,
      value: computeRate(runningQualified, runningLeads),
    });
    dailyLeads.push({ ts, value: bucket.leads });
  }

  return {
    leadsSeries,
    startsSeries,
    completionRateSeries,
    qualifiedPctSeries,
    dailyLeads,
  };
}

function computeRate(numerator: number, denominator: number) {
  if (denominator <= 0) return 0;
  const ratio = (numerator / denominator) * 100;
  return Math.round(ratio * 10) / 10;
}

function computeRelativeChange(current: number, previous: number) {
  if (previous === 0) {
    return current === 0 ? 0 : 100;
  }
  const change = ((current - previous) / previous) * 100;
  return Math.round(change);
}

function computeDifference(current: number, previous: number) {
  const diff = current - previous;
  return Math.round(diff * 10) / 10;
}

function ensureSeries(
  series: Array<{ ts: number; value: number }>,
  fallbackTs: number
) {
  if (series.length > 0) return series;
  return [{ ts: fallbackTs, value: 0 }];
}

function makeEmptyResponse({
  rangeKey,
  start,
  end,
  previousStart,
  previousEnd,
  planTier,
  planLimit,
  currentPeriodEnd,
}: {
  rangeKey: DashboardRange;
  start: number;
  end: number;
  previousStart: number;
  previousEnd: number;
  planTier: 'launch' | 'pro' | 'scale' | null;
  planLimit: number | null;
  currentPeriodEnd: number | null;
}) {
  const emptySeries = [{ ts: start, value: 0 }];
  return {
    range: { key: rangeKey, start, end, previousStart, previousEnd },
    metrics: {
      leads: { value: 0, delta: 0, series: emptySeries },
      starts: { value: 0, delta: 0, series: emptySeries },
      completionRate: { value: 0, delta: 0, series: emptySeries },
      qualifiedPct: { value: 0, delta: 0, series: emptySeries },
    },
    dailyLeads: emptySeries,
    leads: [],
    plan: {
      tier: planTier,
      leadLimit: planLimit,
      currentPeriodEnd,
    },
  };
}
