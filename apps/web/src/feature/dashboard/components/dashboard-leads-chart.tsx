import { api } from '@aery/backend/_generated/api';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@aery/ui/components/chart';
import { Skeleton } from '@aery/ui/components/skeleton';
import { useQuery } from 'convex/react';
import { useMemo } from 'react';
import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts';

import type { DashboardDateRangeValue } from '../lib/dashboard-date-range-options';

const chartConfig = {
  leads: {
    label: 'Leads',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

type DashboardLeadsChartProps = {
  range: DashboardDateRangeValue;
};

function formatDateLabel(ts: number) {
  return new Date(ts).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function DashboardLeadsChart({ range }: DashboardLeadsChartProps) {
  const timeZoneOffsetMinutes = useMemo(() => new Date().getTimezoneOffset(), []);
  const points = useQuery(api.leads.queries.getDashboardDailyLeads, {
    range,
    timeZoneOffsetMinutes,
  });
  const isLoading = points === undefined;

  const chartData = useMemo(() => {
    if (!points) return [];
    return points.map(point => ({
      ts: point.ts,
      leads: point.leads,
    }));
  }, [points]);

  return (
    <div className="space-y-4">
      <h3 className="text-base font-medium text-foreground">Leads per day</h3>
      <div className="rounded-xl border border-border/60 bg-card/80 p-6 lg:p-8">
        {isLoading ? (
          <Skeleton className="h-[200px] w-full rounded-lg" />
        ) : chartData.length === 0 ? (
          <div className="text-muted-foreground flex h-[200px] w-full items-center justify-center text-sm">
            No lead activity in this range yet.
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="aspect-auto h-[200px] w-full">
            <AreaChart data={chartData} margin={{ left: 0, right: 0, top: 8, bottom: 0 }}>
              <defs>
                <linearGradient id="fillLeads" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-leads)" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="var(--color-leads)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeOpacity={0.06} strokeDasharray="4 4" />
              <XAxis
                dataKey="ts"
                tickLine={false}
                axisLine={false}
                tickMargin={12}
                interval="preserveStartEnd"
                tickFormatter={formatDateLabel}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
              />
              <ChartTooltip
                cursor={{
                  stroke: 'var(--border)',
                  strokeWidth: 1,
                  strokeOpacity: 0.3,
                }}
                content={props => {
                  const firstPoint = props?.payload?.[0]?.payload;
                  const ts = typeof firstPoint?.ts === 'number' ? firstPoint.ts : null;
                  return (
                    <ChartTooltipContent
                      {...props}
                      labelFormatter={() => (ts ? formatDateLabel(ts) : '')}
                      indicator="dot"
                    />
                  );
                }}
              />
              <Area
                dataKey="leads"
                type="monotone"
                fill="url(#fillLeads)"
                stroke="var(--color-leads)"
                strokeWidth={1.5}
              />
            </AreaChart>
          </ChartContainer>
        )}
      </div>
    </div>
  );
}
