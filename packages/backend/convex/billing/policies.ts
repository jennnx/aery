import type { PlanTier } from '../types';

export type PlanLimits = {
  leadQuota: number | null;
  aiCreditQuota: number | null;
  quizQuota: number | null;
  businessProfileQuota: number | null;
};

export const PLAN_POLICIES: Record<PlanTier, PlanLimits> = {
  launch: {
    leadQuota: 100,
    aiCreditQuota: 300,
    quizQuota: 1,
    businessProfileQuota: 1,
  },
  pro: {
    leadQuota: 500,
    aiCreditQuota: 1000,
    quizQuota: 10,
    businessProfileQuota: 5,
  },
  scale: {
    leadQuota: 3000,
    aiCreditQuota: 5000,
    quizQuota: null,
    businessProfileQuota: null,
  },
};

export function resolvePlanLimits(
  plan: PlanTier | null | undefined
): PlanLimits | undefined {
  if (!plan) return undefined;
  return PLAN_POLICIES[plan];
}
