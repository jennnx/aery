import type { OrderedQuery, Query } from 'convex/server';
import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import type { DataModel, Doc, Id } from '../_generated/dataModel';
import { aggregateImpressionsForQuizzesInRange } from '../analytics/impressions';
import { aggregateSessionsForQuizzesInRange } from '../analytics/sessions';
import { ensureQuizOwnedBy } from '../users/ownership';
import { requireAuth } from '../users/utils';
import { zQuery } from '../utils/zod';
import { calculateAverageLeadScore } from './utils';

/**
 * Compares two lead scores for sorting.
 * Based on apps/web/src/lib/lead-score-sorter.ts
 *
 * Sort order:
 * - Descending: Numbers (10→1), then Strings (A→Z)
 * - Ascending: Strings (Z→A), then Numbers (1→10)
 */
function compareLeadScores(
  scoreA: number | string,
  scoreB: number | string,
  sortOrder: 'asc' | 'desc'
): number {
  const aIsNumber = typeof scoreA === 'number';
  const bIsNumber = typeof scoreB === 'number';

  // Both are numbers: sort by magnitude
  if (aIsNumber && bIsNumber) {
    return sortOrder === 'desc' ? scoreB - scoreA : scoreA - scoreB;
  }

  // Both are strings: sort alphabetically (A is better than Z)
  if (!aIsNumber && !bIsNumber) {
    const comparison = String(scoreA).localeCompare(String(scoreB));
    return sortOrder === 'desc' ? comparison : -comparison;
  }

  // Mixed types: numbers come first in desc, strings come first in asc
  if (sortOrder === 'desc') {
    return aIsNumber ? -1 : 1;
  } else {
    return aIsNumber ? 1 : -1;
  }
}

const DAY_MS = 24 * 60 * 60 * 1000;

const DASHBOARD_RANGE = z.union([
  z.literal('this-month'),
  z.literal('last-7-days'),
  z.literal('last-30-days'),
]);

type DashboardRange = 'this-month' | 'last-7-days' | 'last-30-days';

const DEFAULT_STATS = {
  leads: 0,
  impressions: 0,
  completionRate: 0,
  averageLeadScore: '-' as const,
} as const;

export const getDashboardStats = zQuery({
  args: {
    range: DASHBOARD_RANGE,
    timeZoneOffsetMinutes: z.number().optional(),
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

    // Aggregate sessions across all quizzes for impressions/starts/completions
    const quizIds = quizzes.map(q => q._id);
    const [impressions, sess] = await Promise.all([
      aggregateImpressionsForQuizzesInRange(ctx, quizIds, rangeStartUtc, rangeEndUtcExclusive),
      aggregateSessionsForQuizzesInRange(ctx, quizIds, rangeStartUtc, rangeEndUtcExclusive),
    ]);
    const { starts, completions } = sess;
    const averageLeadScore = calculateAverageLeadScore(allLeadScores);

    return {
      leads: leadsCount,
      impressions,
      completionRate: starts > 0 ? Math.round((completions / starts) * 100) : 0,
      averageLeadScore,
    };
  },
});

export const getDashboardDailyLeads = zQuery({
  args: {
    range: DASHBOARD_RANGE,
    timeZoneOffsetMinutes: z.number().optional(),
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

export const getTopQuizzes = zQuery({
  args: {
    range: DASHBOARD_RANGE,
    timeZoneOffsetMinutes: z.number().optional(),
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

      // Count impressions per quiz from sessions in the range
      const impressionsInRange = await ctx.db
        .query('quizImpressions')
        .withIndex('by_quiz', q =>
          q
            .eq('quizId', quiz._id)
            .gte('_creationTime', rangeStartUtc)
            .lt('_creationTime', rangeEndUtcExclusive)
        )
        .collect();

      rows.push({
        quizId: quiz._id,
        title: quiz.title,
        leads: leadCount,
        impressions: impressionsInRange.length,
        averageLeadScore,
      });
    }

    rows.sort((a, b) => b.leads - a.leads);

    return rows.slice(0, TOP_QUIZ_LIMIT);
  },
});

export const countRecentLeads = zQuery({
  args: {
    range: DASHBOARD_RANGE,
    timeZoneOffsetMinutes: z.number().optional(),
    businessProfileId: zid('businessProfiles'),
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

export const getRecentLeads = zQuery({
  args: {
    range: DASHBOARD_RANGE,
    timeZoneOffsetMinutes: z.number().optional(),
    businessProfileId: zid('businessProfiles'),
    paginationOpts: z.object({
      numItems: z.number(),
      cursor: z.string().optional(),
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
        pii: lead.pii,
        leadScore: lead.leadScore,
        notes: lead.notes ?? null,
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

export const getLeadsForTable = zQuery({
  args: {
    businessProfileId: zid('businessProfiles'),
    quizId: zid('quizzes').optional(),
    dateFrom: z.number().optional(),
    dateTo: z.number().optional(),
    searchText: z.string().optional(),
    sortBy: z.string().optional(),
    sortOrder: z.union([z.literal('asc'), z.literal('desc')]).optional(),
    paginationOpts: z.object({
      numItems: z.number(),
      cursor: z.string().optional(),
    }),
  },
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    const limit = Math.max(1, Math.min(args.paginationOpts.numItems, 50));

    // Build query based on filters
    const quizId = args.quizId;
    const dateFrom = args.dateFrom;
    const dateTo = args.dateTo;

    const tableQuery = ctx.db.query('leads');
    let indexedQuery: Query<DataModel['leads']>;

    // Start with appropriate index and apply date range if needed
    if (quizId !== undefined) {
      // Filter by quiz
      if (dateFrom !== undefined && dateTo !== undefined) {
        indexedQuery = tableQuery.withIndex('by_quiz', q =>
          q.eq('quizId', quizId).gte('_creationTime', dateFrom).lte('_creationTime', dateTo)
        );
      } else if (dateFrom !== undefined) {
        indexedQuery = tableQuery.withIndex('by_quiz', q =>
          q.eq('quizId', quizId).gte('_creationTime', dateFrom)
        );
      } else if (dateTo !== undefined) {
        indexedQuery = tableQuery.withIndex('by_quiz', q =>
          q.eq('quizId', quizId).lte('_creationTime', dateTo)
        );
      } else {
        indexedQuery = tableQuery.withIndex('by_quiz', q => q.eq('quizId', quizId));
      }
    } else {
      // Filter by business profile
      if (dateFrom !== undefined && dateTo !== undefined) {
        indexedQuery = tableQuery.withIndex('by_profile', q =>
          q
            .eq('businessProfileId', args.businessProfileId)
            .gte('_creationTime', dateFrom)
            .lte('_creationTime', dateTo)
        );
      } else if (dateFrom !== undefined) {
        indexedQuery = tableQuery.withIndex('by_profile', q =>
          q.eq('businessProfileId', args.businessProfileId).gte('_creationTime', dateFrom)
        );
      } else if (dateTo !== undefined) {
        indexedQuery = tableQuery.withIndex('by_profile', q =>
          q.eq('businessProfileId', args.businessProfileId).lte('_creationTime', dateTo)
        );
      } else {
        indexedQuery = tableQuery.withIndex('by_profile', q =>
          q.eq('businessProfileId', args.businessProfileId)
        );
      }
    }

    const sortBy = args.sortBy ?? '_creationTime';
    const sortOrder = args.sortOrder ?? 'desc';

    let filteredLeads: Doc<'leads'>[];
    let continueCursor: string | null = null;
    let isDone = false;

    // Handle sorting by leadScore separately (requires manual sorting)
    if (sortBy === 'leadScore') {
      // Collect all results for manual sorting
      const allLeads = await indexedQuery.collect();

      // Apply leadScore sorting using helper function
      const sortedLeads = allLeads.sort((a, b) =>
        compareLeadScores(a.leadScore, b.leadScore, sortOrder)
      );

      // Manual pagination
      const cursorNum = args.paginationOpts.cursor
        ? Number.parseInt(args.paginationOpts.cursor, 10)
        : 0;
      const start = cursorNum;
      const end = start + limit;

      filteredLeads = sortedLeads.slice(start, end);
      isDone = end >= sortedLeads.length;
      continueCursor = isDone ? null : String(end);
    } else {
      // Use Convex index-based sorting for _creationTime
      const orderedQuery: OrderedQuery<DataModel['leads']> = indexedQuery.order(sortOrder);

      const pageResult = await orderedQuery.paginate({
        numItems: limit,
        cursor: args.paginationOpts.cursor ?? null,
      });

      filteredLeads = pageResult.page;
      continueCursor = pageResult.continueCursor ?? null;
      isDone = pageResult.isDone;
    }

    // Post-pagination filtering for search text
    if (args.searchText) {
      const searchLower = args.searchText.toLowerCase();
      filteredLeads = filteredLeads.filter(lead => {
        const emailMatch = lead.pii.email?.toLowerCase().includes(searchLower);
        const fullNameMatch = lead.pii.fullName?.toLowerCase().includes(searchLower);
        const firstNameMatch = lead.pii.firstName?.toLowerCase().includes(searchLower);
        const lastNameMatch = lead.pii.lastName?.toLowerCase().includes(searchLower);
        const companyMatch = lead.pii.companyName?.toLowerCase().includes(searchLower);
        const phoneMatch = lead.pii.phone?.toLowerCase().includes(searchLower);
        const nameMatch = lead.pii.name?.toLowerCase().includes(searchLower);

        return (
          emailMatch ||
          fullNameMatch ||
          firstNameMatch ||
          lastNameMatch ||
          companyMatch ||
          phoneMatch ||
          nameMatch
        );
      });
    }

    // Fetch quiz data for each lead (with caching)
    const quizCache = new Map<Id<'quizzes'>, Doc<'quizzes'> | null>();
    const leadsWithQuizData: Array<{
      lead: Doc<'leads'>;
      quiz: Doc<'quizzes'> | null;
    }> = [];

    for (const lead of filteredLeads) {
      let quiz = quizCache.get(lead.quizId);
      if (quiz === undefined) {
        quiz = await ctx.db.get(lead.quizId);
        quizCache.set(lead.quizId, quiz ?? null);
      }

      leadsWithQuizData.push({ lead, quiz });
    }

    return {
      leads: leadsWithQuizData.map(({ lead, quiz }) => ({
        leadId: lead._id,
        quizId: quiz?._id ?? lead.quizId,
        quizSlug: quiz?.slug ?? '',
        quizTitle: quiz?.title ?? 'Unknown Quiz',
        createdAt: lead._creationTime,
        pii: lead.pii,
        leadScore: lead.leadScore,
        notes: lead.notes ?? null,
      })),
      continueCursor,
      isDone,
    };
  },
});

export const countLeadsForTable = zQuery({
  args: {
    businessProfileId: zid('businessProfiles'),
    quizId: zid('quizzes').optional(),
    dateFrom: z.number().optional(),
    dateTo: z.number().optional(),
    searchText: z.string().optional(),
  },
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    // Build query based on filters
    const quizId = args.quizId;
    const dateFrom = args.dateFrom;
    const dateTo = args.dateTo;

    const tableQuery = ctx.db.query('leads');
    let indexedQuery: Query<DataModel['leads']>;

    // Start with appropriate index and apply date range if needed
    if (quizId !== undefined) {
      // Filter by quiz
      if (dateFrom !== undefined && dateTo !== undefined) {
        indexedQuery = tableQuery.withIndex('by_quiz', q =>
          q.eq('quizId', quizId).gte('_creationTime', dateFrom).lte('_creationTime', dateTo)
        );
      } else if (dateFrom !== undefined) {
        indexedQuery = tableQuery.withIndex('by_quiz', q =>
          q.eq('quizId', quizId).gte('_creationTime', dateFrom)
        );
      } else if (dateTo !== undefined) {
        indexedQuery = tableQuery.withIndex('by_quiz', q =>
          q.eq('quizId', quizId).lte('_creationTime', dateTo)
        );
      } else {
        indexedQuery = tableQuery.withIndex('by_quiz', q => q.eq('quizId', quizId));
      }
    } else {
      // Filter by business profile
      if (dateFrom !== undefined && dateTo !== undefined) {
        indexedQuery = tableQuery.withIndex('by_profile', q =>
          q
            .eq('businessProfileId', args.businessProfileId)
            .gte('_creationTime', dateFrom)
            .lte('_creationTime', dateTo)
        );
      } else if (dateFrom !== undefined) {
        indexedQuery = tableQuery.withIndex('by_profile', q =>
          q.eq('businessProfileId', args.businessProfileId).gte('_creationTime', dateFrom)
        );
      } else if (dateTo !== undefined) {
        indexedQuery = tableQuery.withIndex('by_profile', q =>
          q.eq('businessProfileId', args.businessProfileId).lte('_creationTime', dateTo)
        );
      } else {
        indexedQuery = tableQuery.withIndex('by_profile', q =>
          q.eq('businessProfileId', args.businessProfileId)
        );
      }
    }

    // Collect all leads matching filters
    const leads = await indexedQuery.collect();

    // Apply search filter if provided
    if (args.searchText) {
      const searchLower = args.searchText.toLowerCase();
      const filteredLeads = leads.filter(lead => {
        const emailMatch = lead.pii.email?.toLowerCase().includes(searchLower);
        const fullNameMatch = lead.pii.fullName?.toLowerCase().includes(searchLower);
        const firstNameMatch = lead.pii.firstName?.toLowerCase().includes(searchLower);
        const lastNameMatch = lead.pii.lastName?.toLowerCase().includes(searchLower);
        const companyMatch = lead.pii.companyName?.toLowerCase().includes(searchLower);
        const phoneMatch = lead.pii.phone?.toLowerCase().includes(searchLower);
        const nameMatch = lead.pii.name?.toLowerCase().includes(searchLower);

        return (
          emailMatch ||
          fullNameMatch ||
          firstNameMatch ||
          lastNameMatch ||
          companyMatch ||
          phoneMatch ||
          nameMatch
        );
      });
      return filteredLeads.length;
    }

    return leads.length;
  },
});

export const getLeadById = zQuery({
  args: {
    leadId: zid('leads'),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const lead = await ctx.db.get(args.leadId);
    if (!lead) {
      return null;
    }

    // Verify ownership via the quiz
    const quiz = await ctx.db.get(lead.quizId);
    if (!quiz) {
      return null;
    }

    // Use ensureQuizOwnedBy to verify the user owns this quiz
    await ensureQuizOwnedBy(ctx, quiz._id, user.workosUserId);

    // Fetch related data
    const submission = await ctx.db.get(lead.submissionId);
    const release = lead.releaseId ? await ctx.db.get(lead.releaseId) : null;

    if (!submission) {
      return null;
    }

    // Parse release payload to get questions
    let questions: unknown[] = [];
    if (release?.payload) {
      const payload = release.payload as { Q?: unknown[] };
      questions = payload.Q ?? [];
    }

    // Derive attempt duration and generation time from the session if present
    let durationMs: number | null = null;
    let resultGenerationMs: number | null = null;
    let sessionMeta: {
      utm: {
        source?: string;
        medium?: string;
        campaign?: string;
        content?: string;
        term?: string;
      } | null;
      referrer: string | null;
      embedHost: string | null;
      userAgent: string | null;
    } | null = null;
    if (submission.clientSessionId) {
      try {
        const session = await ctx.db.get(submission.clientSessionId as Id<'quizSessions'>);
        if (session) {
          const start = session.startedAt;
          const end = session.completedAt;
          if (typeof start === 'number' && typeof end === 'number' && end >= start) {
            durationMs = end - start;
          }
          if (typeof session.resultGenerationMs === 'number') {
            resultGenerationMs = session.resultGenerationMs;
          }
          sessionMeta = {
            utm: session.utm ?? null,
            referrer: session.referrer ?? null,
            embedHost: session.embedHost ?? null,
            userAgent: session.userAgent ?? null,
          };
        }
      } catch {
        // best-effort
      }
    }

    return {
      lead: {
        _id: lead._id,
        pii: lead.pii,
        leadScore: lead.leadScore,
        notes: lead.notes ?? null,
        // Expose sync envelope for UI (e.g., CRM sync status badges)
        sync: lead.sync ?? null,
        createdAt: lead._creationTime,
      },
      submission: {
        _id: submission._id,
        answers: submission.answers,
        markdownResult: submission.markdownResult,
        source: submission.source,
        delivery: submission.delivery ?? null,
        durationMs,
        resultGenerationMs,
        sessionMeta,
      },
      quiz: {
        _id: quiz._id,
        title: quiz.title,
        slug: quiz.slug,
      },
      questions,
    };
  },
});

export const getLeadResultById = zQuery({
  args: {
    leadId: zid('leads'),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const lead = await ctx.db.get(args.leadId);
    if (!lead) {
      return null;
    }

    // Verify ownership via the quiz
    const quiz = await ctx.db.get(lead.quizId);
    if (!quiz) {
      return null;
    }

    // Use ensureQuizOwnedBy to verify the user owns this quiz
    await ensureQuizOwnedBy(ctx, quiz._id, user.workosUserId);

    // Fetch related data
    const submission = await ctx.db.get(lead.submissionId);
    const release = lead.releaseId ? await ctx.db.get(lead.releaseId) : null;

    if (!submission) {
      return null;
    }

    // Extract theme and business logo from release payload
    let theme = null;
    let businessLogoImageStorageId = null;
    let businessLogoPlacement = null;
    let displayAeryLogo = true;

    if (release?.payload) {
      const payload = release.payload as {
        C?: {
          theme?: unknown;
          businessLogo?: { enabled?: boolean; imageStorageId?: string; placement?: string };
          displayAeryLogo?: boolean;
        };
      };
      theme = payload.C?.theme ?? null;
      const businessLogo = payload.C?.businessLogo;
      if (businessLogo?.enabled && businessLogo.imageStorageId) {
        businessLogoImageStorageId = businessLogo.imageStorageId;
        businessLogoPlacement = businessLogo.placement ?? 'top-left';
      }
      displayAeryLogo = payload.C?.displayAeryLogo ?? true;
    }

    return {
      quiz: {
        _id: quiz._id,
        title: quiz.title,
      },
      submission: {
        markdownResult: submission.markdownResult,
      },
      theme,
      businessLogoImageStorageId,
      businessLogoPlacement,
      displayAeryLogo,
    };
  },
});

/**
 * Calculates the average lead score from an array of lead scores.
 * - If numeric scores exist, returns their average (excluding non-numeric)
 * - If only string scores exist, returns the mode (most frequent)
 * - If no scores exist, returns 0
 */
