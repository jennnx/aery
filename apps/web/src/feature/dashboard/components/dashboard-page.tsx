import { useState } from 'react';

import { useQuery } from 'convex/react';

import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { api } from '@aery/backend/_generated/api';

import { DashboardHeader } from './dashboard-header';
import { MetricHero } from './metric-hero';
import { DailyLeadsChart } from './daily-leads-chart';
import { LeadExplorer } from './lead-explorer';
import { UsageAndLimits } from './usage-and-limits';
import { CRMSync } from './crm-sync';
import { LeadQuality } from './lead-quality';
import type { DashboardRange } from './types';

export default function Dashboard() {
  const [range, setRange] = useState<DashboardRange>('mtd');
  const overview = useQuery(api.leads.queries.getDashboardOverview, { range });

  const metrics = overview?.metrics ?? null;
  const dailyLeads = overview?.dailyLeads ?? [];
  const leads = overview?.leads ?? [];
  const plan = overview?.plan ?? {
    tier: null,
    leadLimit: null,
    currentPeriodEnd: null,
  };
  const isLoading = overview === undefined;

  return (
    <UniversalMainPadding>
      <div className="flex w-full flex-col gap-6 py-4">
        <DashboardHeader range={range} onRangeChange={setRange} />
        <MetricHero metrics={metrics} isLoading={isLoading} />
        <DailyLeadsChart data={dailyLeads} isLoading={isLoading} />
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <LeadExplorer rows={leads} isLoading={isLoading} />
            <UsageAndLimits
              plan={plan}
              metrics={metrics}
              isLoading={isLoading}
            />
            <CRMSync />
          </div>
          <div className="xl:col-span-1">
            <LeadQuality leads={leads} />
          </div>
        </div>
      </div>
    </UniversalMainPadding>
  );
}
