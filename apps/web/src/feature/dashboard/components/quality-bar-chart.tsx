import { useMemo } from 'react';

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@aery/ui/components/chart';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  XAxis,
  YAxis,
} from 'recharts';

type QualityBarChartProps = {
  data: Array<{ x0: number; x1: number; count: number }>;
  domainMax: number;
  threshold: number;
};

export function QualityBarChart({
  data,
  domainMax,
  threshold,
}: QualityBarChartProps) {
  const points = useMemo(
    () =>
      data.map(entry => ({
        x: entry.x0 + (entry.x1 - entry.x0) / 2,
        count: entry.count,
      })),
    [data]
  );

  const maxDomain = Math.max(domainMax, threshold, 1);

  return (
    <ChartContainer
      config={{
        bucket: { label: 'Leads', color: 'hsl(var(--chart-2))' },
        threshold: {
          label: 'Target',
          color: 'var(--muted-foreground)',
        },
      }}
      className="aspect-[16/7]"
    >
      <BarChart data={points}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis
          type="number"
          dataKey="x"
          domain={[0, maxDomain]}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          width={32}
        />
        <ChartTooltip content={props => <ChartTooltipContent {...props} />} />
        <Bar
          dataKey="count"
          fill="var(--color-bucket)"
          radius={[4, 4, 0, 0]}
          name="bucket"
        />
        <ReferenceLine
          x={Math.min(threshold, maxDomain)}
          stroke="var(--color-threshold)"
          strokeDasharray="3 3"
        />
      </BarChart>
    </ChartContainer>
  );
}
