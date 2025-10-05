import { useMemo } from 'react';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@aery/ui/components/chart';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import type { MetricSeriesPoint } from './types';
import { formatDelta } from './utils';

type MetricCardProps = {
  title: string;
  value: string;
  delta?: number;
  series: Array<MetricSeriesPoint>;
  seriesKey: string;
  color: string;
};

export function MetricCard({
  title,
  value,
  delta,
  series,
  seriesKey,
  color,
}: MetricCardProps) {
  const chartData = useMemo(
    () =>
      series.map(point => ({
        ts: point.ts,
        value: point.value,
      })),
    [series]
  );

  const deltaStyle =
    typeof delta === 'number'
      ? {
          color: delta >= 0 ? 'var(--chart-3)' : 'var(--destructive)',
        }
      : undefined;

  return (
    <Card className="border-border/60 bg-card/90 relative overflow-hidden border shadow-sm">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-4 h-20 rounded-full opacity-30 blur-2xl"
        style={{
          background: `linear-gradient(135deg, ${color} 0%, transparent 70%)`,
        }}
      />
      <CardHeader className="pb-2">
        <CardTitle className="text-muted-foreground text-sm font-medium">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="flex items-baseline justify-between">
          <div className="text-foreground text-3xl font-semibold tracking-tight">
            {value}
          </div>
          {typeof delta === 'number' && (
            <div className="text-sm font-medium" style={deltaStyle}>
              {delta >= 0 ? '+' : ''}
              {formatDelta(delta)}%
            </div>
          )}
        </div>
        <div className="mt-3">
          <ChartContainer
            config={{
              [seriesKey]: { label: title, color },
            }}
            className="aspect-[5/1] h-16"
          >
            <AreaChart
              data={
                chartData.length > 0
                  ? chartData
                  : [{ ts: Date.now(), value: 0 }]
              }
            >
              <defs>
                <linearGradient
                  id={`${seriesKey}-fill`}
                  x1="0"
                  x2="0"
                  y1="0"
                  y2="1"
                >
                  <stop
                    offset="5%"
                    stopColor={`var(--color-${seriesKey})`}
                    stopOpacity={0.3}
                  />
                  <stop
                    offset="95%"
                    stopColor={`var(--color-${seriesKey})`}
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                opacity={0.2}
              />
              <XAxis dataKey="ts" hide />
              <YAxis hide />
              <Area
                type="monotone"
                dataKey="value"
                stroke={`var(--color-${seriesKey})`}
                fill={`url(#${seriesKey}-fill)`}
                strokeWidth={2}
                isAnimationActive={false}
                name={seriesKey}
              />
              <ChartTooltip
                content={props => <ChartTooltipContent {...props} />}
              />
            </AreaChart>
          </ChartContainer>
        </div>
      </CardContent>
    </Card>
  );
}
