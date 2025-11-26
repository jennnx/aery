import { api } from '@aery/backend/_generated/api';
import { Skeleton } from '@aery/ui/components/skeleton';
import { useQuery } from 'convex/react';
import { useMemo } from 'react';

import type { DashboardDateRangeValue } from '../lib/dashboard-date-range-options';
import { formatAverageLeadScore } from '../lib/format-average-lead-score';
import type { DashboardStatsPayload } from '../lib/types';

const DEFAULT_STATS: DashboardStatsPayload = {
  leads: 0,
  impressions: 0,
  completionRate: 0,
  averageLeadScore: '-',
};

const integerFormatter = new Intl.NumberFormat('en-US');

function formatPercent(value: number, fractionDigits = 0) {
  if (!Number.isFinite(value)) {
    return '0%';
  }

  const formatted = value.toFixed(fractionDigits);
  return `${formatted.replace(/\.0+$/, '')}%`;
}

type DashboardStatsProps = {
  range: DashboardDateRangeValue;
};

export function DashboardStats({ range }: DashboardStatsProps) {
  const timeZoneOffsetMinutes = useMemo(() => new Date().getTimezoneOffset(), []);
  const stats = useQuery(api.leads.queries.getDashboardStats, {
    range,
    timeZoneOffsetMinutes,
  });
  const isLoading = stats === undefined;

  const cards = useMemo(() => {
    const data = stats ?? DEFAULT_STATS;

    return [
      {
        label: 'Leads',
        value: integerFormatter.format(data.leads),
      },
      {
        label: 'Impressions',
        value: integerFormatter.format(data.impressions),
      },
      {
        label: 'Completion rate',
        value: formatPercent(data.completionRate),
      },
      {
        label: 'Avg. lead score',
        value: formatAverageLeadScore(data.averageLeadScore),
      },
    ];
  }, [stats]);

  const skeletonIds = useMemo(() => Array.from({ length: 4 }, (_, i) => `skeleton-${i}`), []);

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
      {isLoading
        ? skeletonIds.map(id => (
            <div key={id} className="rounded-xl border border-border/60 bg-card/80 p-5 lg:p-6">
              <Skeleton className="mb-3 h-3.5 w-20" />
              <Skeleton className="mb-2 h-8 w-20" />
              <Skeleton className="h-3 w-16" />
            </div>
          ))
        : cards.map(card => (
            <div
              key={card.label}
              className="rounded-xl border border-border/60 bg-card/80 p-5 transition-colors hover:border-border lg:p-6"
            >
              <p className="text-sm text-muted-foreground">{card.label}</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                {card.value}
              </p>
            </div>
          ))}
    </div>
  );
}
