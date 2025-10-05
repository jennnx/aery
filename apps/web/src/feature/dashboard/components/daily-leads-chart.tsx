import { useMemo } from 'react';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@aery/ui/components/chart';
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';

import type { MetricSeriesPoint } from './types';
import { formatShortDate } from './utils';

type DailyLeadsChartProps = {
  data: Array<MetricSeriesPoint>;
  isLoading: boolean;
};

export function DailyLeadsChart({ data, isLoading }: DailyLeadsChartProps) {
  const chartData = useMemo(
    () =>
      data.map(point => ({
        date: formatShortDate(point.ts),
        leads: point.value,
      })),
    [data]
  );

  return (
    <Card className="border-border/60 bg-card/90 border shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-foreground text-lg font-semibold">
          Daily leads
        </CardTitle>
        <CardDescription>
          Lead generation momentum for the selected timeframe.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        {isLoading ? (
          <p className="text-muted-foreground text-sm">
            Loading lead activity…
          </p>
        ) : chartData.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No leads captured in this range yet.
          </p>
        ) : (
          <ChartContainer
            config={{ leads: { label: 'Leads', color: 'hsl(var(--primary))' } }}
            className="aspect-[16/7]"
          >
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                minTickGap={24}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={32}
                allowDecimals={false}
              />
              <ChartTooltip
                content={props => <ChartTooltipContent {...props} />}
              />
              <Line
                type="monotone"
                dataKey="leads"
                stroke="var(--color-leads)"
                strokeWidth={2}
                dot={false}
                name="leads"
              />
            </LineChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
