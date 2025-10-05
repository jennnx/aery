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
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Progress } from '@aery/ui/components/progress';

import type { DashboardMetrics, PlanInfo } from './types';
import { PLAN_LIMIT_FALLBACK } from './types';
import {
  formatDate,
  formatNumber,
  formatShortDate,
  toDailySeries,
} from './utils';

type UsageAndLimitsProps = {
  plan: PlanInfo;
  metrics: DashboardMetrics | null;
  isLoading: boolean;
};

export function UsageAndLimits({
  plan,
  metrics,
  isLoading,
}: UsageAndLimitsProps) {
  const consumed = metrics?.leads.value ?? 0;
  const planCap = plan.leadLimit ?? PLAN_LIMIT_FALLBACK;
  const percent =
    planCap > 0 ? Math.min(100, Math.round((consumed / planCap) * 100)) : 0;
  const dailyTrend = useMemo(
    () => toDailySeries(metrics?.leads.series ?? []),
    [metrics]
  );
  const dailyChart = useMemo(
    () =>
      dailyTrend.map(point => ({
        date: formatShortDate(point.ts),
        leads: point.value,
      })),
    [dailyTrend]
  );

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Card className="border-border/60 bg-card/90 h-full border shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-foreground text-lg font-semibold">
            Leads this range
          </CardTitle>
          <CardDescription>
            Track captured leads against your plan capacity.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="text-muted-foreground mb-3 text-sm">
            <span className="text-foreground font-semibold">
              {isLoading ? '—' : formatNumber(consumed)}
            </span>{' '}
            / {planCap.toLocaleString()} leads
          </div>
          <Progress value={percent} className="h-2" />
          <div className="text-muted-foreground mt-2 text-xs">
            Resets on{' '}
            {plan.currentPeriodEnd ? formatDate(plan.currentPeriodEnd) : '—'}
          </div>
          <div className="text-muted-foreground mt-6 mb-2 text-xs font-medium tracking-wide uppercase">
            Daily leads trend
          </div>
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Loading trend…</p>
          ) : dailyChart.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No leads captured yet.
            </p>
          ) : (
            <ChartContainer
              config={{
                leads: { label: 'Leads', color: 'hsl(var(--chart-1))' },
              }}
              className="aspect-[5/2]"
            >
              <AreaChart data={dailyChart}>
                <defs>
                  <linearGradient
                    id="usage-leads-fill"
                    x1="0"
                    x2="0"
                    y1="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="var(--color-leads)"
                      stopOpacity={0.25}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--color-leads)"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  opacity={0.35}
                />
                <XAxis dataKey="date" tickLine={false} axisLine={false} />
                <YAxis hide />
                <ChartTooltip
                  content={props => <ChartTooltipContent {...props} />}
                />
                <Area
                  type="monotone"
                  dataKey="leads"
                  stroke="var(--color-leads)"
                  fill="url(#usage-leads-fill)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>
      <Card className="border-border/60 bg-card/90 h-full border shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-foreground text-lg font-semibold">
            Credits
          </CardTitle>
          <CardDescription>
            Monitor how AI actions consume your monthly credits.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <p className="text-muted-foreground text-sm">
            Credit usage tracking is coming soon.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
