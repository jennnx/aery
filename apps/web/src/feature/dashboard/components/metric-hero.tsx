import { useMemo } from 'react';

import { Badge } from '@aery/ui/components/badge';

import type { DashboardMetrics, MetricSeriesPoint } from './types';
import { formatNumber, formatPercent } from './utils';
import { MetricCard } from './metric-card';

type MetricHeroProps = {
  metrics: DashboardMetrics | null;
  isLoading: boolean;
};

export function MetricHero({ metrics, isLoading }: MetricHeroProps) {
  const fallbackSeries = useMemo<Array<MetricSeriesPoint>>(
    () => [{ ts: Date.now(), value: 0 }],
    []
  );

  const leads = metrics?.leads ?? {
    value: 0,
    delta: 0,
    series: fallbackSeries,
  };
  const starts = metrics?.starts ?? {
    value: 0,
    delta: 0,
    series: fallbackSeries,
  };
  const completionRate = metrics?.completionRate ?? {
    value: 0,
    delta: 0,
    series: fallbackSeries,
  };
  const qualifiedPct = metrics?.qualifiedPct ?? {
    value: 0,
    delta: 0,
    series: fallbackSeries,
  };

  return (
    <section className="border-border/60 bg-card/80 space-y-6 rounded-3xl border p-6 shadow-sm">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-foreground text-2xl font-semibold tracking-tight">
            Funnel health
          </h2>
          <p className="text-muted-foreground text-sm">
            Key conversion signals across your quizzes for the selected range.
          </p>
        </div>
        <Badge
          variant="secondary"
          className="border-secondary/40 bg-secondary/20 text-secondary-foreground w-fit border"
        >
          Live refresh
        </Badge>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Leads"
          value={isLoading ? '—' : formatNumber(leads.value)}
          delta={isLoading ? undefined : leads.delta}
          series={leads.series}
          seriesKey="leads"
          color="hsl(var(--chart-1))"
        />
        <MetricCard
          title="Quiz starts"
          value={isLoading ? '—' : formatNumber(starts.value)}
          delta={isLoading ? undefined : starts.delta}
          series={starts.series}
          seriesKey="starts"
          color="hsl(var(--chart-2))"
        />
        <MetricCard
          title="Completion rate"
          value={isLoading ? '—' : formatPercent(completionRate.value)}
          delta={isLoading ? undefined : completionRate.delta}
          series={completionRate.series}
          seriesKey="completion"
          color="hsl(var(--chart-3))"
        />
        <MetricCard
          title="Marketing consent"
          value={isLoading ? '—' : formatPercent(qualifiedPct.value)}
          delta={isLoading ? undefined : qualifiedPct.delta}
          series={qualifiedPct.series}
          seriesKey="qualified"
          color="hsl(var(--chart-4))"
        />
      </div>
    </section>
  );
}
