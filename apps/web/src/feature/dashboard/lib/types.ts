import type { api } from '@aery/backend/_generated/api';
import type { Doc } from '@aery/backend/_generated/dataModel';
import type { FunctionReturnType } from 'convex/server';

export type DashboardStatsPayload = FunctionReturnType<typeof api.leads.queries.getDashboardStats>;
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
};
