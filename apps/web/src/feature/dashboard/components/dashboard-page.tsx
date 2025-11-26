import { useMemo } from 'react';
import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { useAppAuth } from '@/hooks/use-app-auth';
import { useDashboardDateRange } from '../hooks/use-dashboard-date-range';
import { getGreeting } from '../lib/greeting-messages';
import { DashboardDateRangeSelect } from './dashboard-date-range-select';
import { DashboardLeadsChart } from './dashboard-leads-chart';
import { DashboardRecentLeadsTable } from './dashboard-recent-leads-table';
import { DashboardStats } from './dashboard-stats';
import { DashboardTopQuizzesCard } from './dashboard-top-quizzes-card';
import { DashboardUsageCard } from './dashboard-usage-card';

export default function Dashboard() {
  const { dateRange, handleRangeChange } = useDashboardDateRange();
  const { workosUser } = useAppAuth();

  const greeting = useMemo(() => getGreeting(workosUser?.firstName), [workosUser?.firstName]);

  return (
    <div className="min-h-full bg-gradient-to-b from-muted/30 via-background to-background">
      <UniversalMainPadding>
        <div className="mx-auto flex max-w-screen-xl flex-col pb-20">
          {/* Header Section */}
          <header className="mb-8 pt-3 lg:mb-10 lg:pt-4">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground lg:text-3xl">
                {greeting}
              </h1>
              <DashboardDateRangeSelect value={dateRange} onValueChange={handleRangeChange} />
            </div>
          </header>

          {/* Stats Grid */}
          <DashboardStats range={dateRange} />

          {/* Charts Section */}
          <section className="mt-12 space-y-8 lg:mt-16 lg:space-y-10">
            <DashboardLeadsChart range={dateRange} />

            <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">
              <DashboardUsageCard />
              <DashboardTopQuizzesCard range={dateRange} />
            </div>
          </section>

          {/* Recent Activity */}
          <section className="mt-12 lg:mt-16">
            <DashboardRecentLeadsTable range={dateRange} />
          </section>
        </div>
      </UniversalMainPadding>
    </div>
  );
}
