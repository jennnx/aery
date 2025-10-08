import { api } from '@aery/backend/_generated/api';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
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
  const timeZoneOffsetMinutes = useMemo(
    () => new Date().getTimezoneOffset(),
    []
  );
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
    <Card className="border-border/50 bg-card/80 ring-border/40 border shadow-sm ring-1">
      <CardHeader className="gap-2 px-8 pt-10 pb-0">
        <CardTitle className="">Leads per day</CardTitle>
      </CardHeader>
      <CardContent className="px-8 pt-8 pb-10">
        {isLoading ? (
          <Skeleton className="h-[240px] w-full" />
        ) : chartData.length === 0 ? (
          <div className="text-muted-foreground flex h-[240px] w-full items-center justify-center text-sm">
            No lead activity in this range yet.
          </div>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-[240px] w-full"
          >
            <AreaChart
              data={chartData}
              margin={{ left: 12, right: 12, top: 12, bottom: 0 }}
            >
              <defs>
                <linearGradient id="fillLeads" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-leads)"
                    stopOpacity={0.8}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-leads)"
                    stopOpacity={0.1}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeOpacity={0.1} />
              <XAxis
                dataKey="ts"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                interval="preserveStartEnd"
                tickFormatter={formatDateLabel}
              />
              <ChartTooltip
                cursor={{
                  stroke: 'var(--border)',
                  strokeWidth: 1,
                  strokeOpacity: 0.4,
                }}
                content={props => {
                  const firstPoint = props?.payload?.[0]?.payload;
                  const ts =
                    typeof firstPoint?.ts === 'number' ? firstPoint.ts : null;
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
                strokeWidth={2}
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
