import type { Doc } from '@aery/backend/_generated/dataModel';

export type DashboardStatsPayload = {
  leads: number;
  impressions: number;
  completionRate: number;
  averageLeadScore: number;
};

export type DashboardDailyLeadPoint = {
  ts: number;
  leads: number;
};

export type MetricSeriesPoint = {
  ts: number;
  value: number;
};

export type DashboardLead = Doc<'leads'> & {
  quizTitle: string;
  metrics?: Doc<'submissions'>['metrics'];
};
