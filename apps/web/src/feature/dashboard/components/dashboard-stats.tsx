import { api } from '@aery/backend/_generated/api';
import { Card, CardDescription, CardHeader, CardTitle } from '@aery/ui/components/card';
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
        label: 'Completion Rate',
        value: formatPercent(data.completionRate),
      },
      {
        label: 'Average Lead Score',
        value: formatAverageLeadScore(data.averageLeadScore),
      },
    ];
  }, [stats]);

  const skeletonIds = useMemo(() => Array.from({ length: 4 }, (_, i) => `skeleton-${i}`), []);

  return (
    <div className="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2 xl:grid-cols-4">
      {isLoading
        ? skeletonIds.map(id => (
            <Card
              key={id}
              className="border-border/50 ring-border/40 @container/card flex h-full flex-col border shadow-sm ring-1"
            >
              <CardHeader className="gap-4 p-8">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-32" />
              </CardHeader>
            </Card>
          ))
        : cards.map(card => (
            <Card
              key={card.label}
              className="border-border/50 ring-border/40 @container/card flex h-full border shadow-sm ring-1"
            >
              <CardHeader className="">
                <CardDescription className="text-muted-foreground text-sm">
                  {card.label}
                </CardDescription>
                <CardTitle className="text-3xl font-semibold tracking-tight">
                  {card.value}
                </CardTitle>
              </CardHeader>
            </Card>
          ))}
    </div>
  );
}
