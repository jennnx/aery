import type { Id } from '@aery/backend/_generated/dataModel';

export const RANGE_LABELS = {
  mtd: 'Month to date',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  qtd: 'Quarter to date',
} as const;

export const PLAN_LIMIT_FALLBACK = 100;

export type DashboardRange = keyof typeof RANGE_LABELS;

export type MetricSeriesPoint = {
  ts: number;
  value: number;
};

export type MetricSummary = {
  value: number;
  delta: number;
  series: Array<MetricSeriesPoint>;
};

export type DashboardMetrics = {
  leads: MetricSummary;
  starts: MetricSummary;
  completionRate: MetricSummary;
  qualifiedPct: MetricSummary;
};

export type DashboardLead = {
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
};

export type PlanInfo = {
  tier: 'launch' | 'pro' | 'scale' | null;
  leadLimit: number | null;
  currentPeriodEnd: number | null;
};
