import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import type { PlanTier } from '../types';
import { resolvePlanLimits } from './policies';

const DAY_MS = 24 * 60 * 60 * 1000;

type UserDoc = Doc<'users'> & {
  currentPeriodStart?: number;
  currentPeriodEnd?: number;
};

type BillingWindow = {
  periodStart: number;
  periodEnd: number;
};

function resolveBillingWindow(
  user: UserDoc,
  referenceTimestamp: number
): BillingWindow {
  const start = user.currentPeriodStart ?? startOfMonth(referenceTimestamp);
  const end = user.currentPeriodEnd ?? start + 30 * DAY_MS;

  if (referenceTimestamp >= end) {
    const fallbackStart = startOfMonth(referenceTimestamp);
    return {
      periodStart: fallbackStart,
      periodEnd: fallbackStart + 30 * DAY_MS,
    };
  }

  return { periodStart: start, periodEnd: end };
}

export async function getOrCreateBillingUsageRow(
  ctx: MutationCtx,
  userId: Id<'users'>,
  businessProfileId: Id<'businessProfiles'> | null,
  referenceTimestamp: number
) {
  const user = (await ctx.db.get(userId)) as UserDoc | null;
  if (!user) throw new Error('User not found for usage recording');

  const { periodStart, periodEnd } = resolveBillingWindow(
    user,
    referenceTimestamp
  );

  const existing = await ctx.db
    .query('billingUsage')
    .withIndex('by_user_period', q =>
      q.eq('userId', userId).eq('periodStart', periodStart)
    )
    .first();

  if (existing) {
    if (existing.periodEnd !== periodEnd) {
      await ctx.db.patch(existing._id, { periodEnd });
    }
    return existing;
  }

  const insertedId = await ctx.db.insert('billingUsage', {
    userId,
    businessProfileId,
    periodStart,
    periodEnd,
    leadCount: 0,
    aiCredits: 0,
    quizCount: 0,
    source: 'incremental',
    lastUpdatedAt: Date.now(),
  });

  const created = await ctx.db.get(insertedId);
  if (!created) {
    throw new Error('Failed to create billing usage record');
  }
  return created;
}

export async function recordLeadUsage(
  ctx: MutationCtx,
  params: {
    userId: Id<'users'>;
    businessProfileId: Id<'businessProfiles'> | null;
    occurredAt: number;
  }
) {
  const usage = await getOrCreateBillingUsageRow(
    ctx,
    params.userId,
    params.businessProfileId,
    params.occurredAt
  );

  await ctx.db.patch(usage._id, {
    leadCount: usage.leadCount + 1,
    lastUpdatedAt: Date.now(),
  });
}

export async function recordAiUsage(
  ctx: MutationCtx,
  params: {
    userId: Id<'users'>;
    businessProfileId: Id<'businessProfiles'> | null;
    occurredAt: number;
    credits: number;
  }
) {
  const usage = await getOrCreateBillingUsageRow(
    ctx,
    params.userId,
    params.businessProfileId,
    params.occurredAt
  );

  await ctx.db.patch(usage._id, {
    aiCredits: usage.aiCredits + params.credits,
    lastUpdatedAt: Date.now(),
  });
}

export async function getPlanUsageForUser(
  ctx: QueryCtx,
  userId: Id<'users'>,
  businessProfileId: Id<'businessProfiles'> | null
) {
  const user = (await ctx.db.get(userId)) as UserDoc | null;
  if (!user) return null;

  const now = Date.now();
  const { periodStart, periodEnd } = resolveBillingWindow(user, now);

  const usage = await ctx.db
    .query('billingUsage')
    .withIndex('by_user_period', q =>
      q.eq('userId', userId).eq('periodStart', periodStart)
    )
    .first();

  const limits = resolvePlanLimits(user.planTier as PlanTier | null);

  let leadCount = usage?.leadCount ?? 0;
  let quizCount = usage?.quizCount ?? 0;

  if (!usage) {
    const quizQuery = businessProfileId
      ? ctx.db
          .query('quizzes')
          .withIndex('by_user_and_profile', q =>
            q
              .eq('userId', user.workosUserId)
              .eq('businessProfileId', businessProfileId)
          )
      : ctx.db
          .query('quizzes')
          .withIndex('by_user', q => q.eq('userId', user.workosUserId));

    const quizzes = await quizQuery.collect();
    quizCount = quizzes.length;

    let totalLeads = 0;
    for (const quiz of quizzes) {
      const leads = await ctx.db
        .query('leads')
        .withIndex('by_quiz_and_created_at', q =>
          q
            .eq('quizId', quiz._id)
            .gte('createdAt', periodStart)
            .lt('createdAt', periodEnd)
        )
        .collect();
      totalLeads += leads.length;
    }
    leadCount = totalLeads;
  }

  return {
    periodStart,
    periodEnd,
    lead: {
      used: leadCount,
      limit: limits?.leadQuota ?? null,
    },
    aiCredits: {
      used: usage?.aiCredits ?? 0,
      limit: limits?.aiCreditQuota ?? null,
    },
    quizCount: {
      used: quizCount,
      limit: limits?.quizQuota ?? null,
    },
    planTier: (user.planTier as PlanTier | null) ?? null,
  };
}

function startOfMonth(timestamp: number) {
  const date = new Date(timestamp);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
}
