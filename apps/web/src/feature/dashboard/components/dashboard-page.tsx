import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { useDashboardDateRange } from '../hooks/use-dashboard-date-range';

import { DashboardDateRangeSelect } from './dashboard-date-range-select.tsx';
import { DashboardLeadsChart } from './dashboard-leads-chart.tsx';
import { DashboardRecentLeadsTable } from './dashboard-recent-leads-table.tsx';
import { DashboardStats } from './dashboard-stats.tsx';
import { DashboardTopQuizzesCard } from './dashboard-top-quizzes-card.tsx';
import { DashboardUsageCard } from './dashboard-usage-card.tsx';

export default function Dashboard() {
  const { dateRange, handleRangeChange } = useDashboardDateRange();

  return (
    <UniversalMainPadding>
      <div className="flex flex-col gap-10 pb-12 xl:gap-14">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <DashboardDateRangeSelect value={dateRange} onValueChange={handleRangeChange} />
        </div>

        <DashboardStats range={dateRange} />
        <DashboardLeadsChart range={dateRange} />
        <div className="grid gap-10 xl:grid-cols-2 xl:gap-12">
          <DashboardUsageCard />
          <DashboardTopQuizzesCard range={dateRange} />
        </div>
        <DashboardRecentLeadsTable range={dateRange} />
      </div>
    </UniversalMainPadding>
  );
}
