import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@aery/ui/components/alert-dialog';
import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import { Skeleton } from '@aery/ui/components/skeleton';
import { toast } from '@aery/ui/components/sonner';
import { Table, TableBody, TableCell, TableRow } from '@aery/ui/components/table';
import { cn } from '@aery/ui/lib/utils';
import { useQuery } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { ArrowUpRight, Eye, Pencil, TimerReset } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { formatAverageLeadScore } from '@/feature/dashboard/lib/format-average-lead-score';

const DAY_MS = 24 * 60 * 60 * 1000;
const NUMBER_FORMATTER = new Intl.NumberFormat('en-US');

type QuizDetailResponse = FunctionReturnType<typeof api.quizzes.queries.getQuizDetail>;
type UiDetail = {
  quiz: {
    title: string;
    purpose: string;
    status: 'active' | 'draft';
    updatedAt: number;
    liveUrl: string | null;
  };
  metrics: {
    leads: number;
    averageLeadScore: number | string;
  };
  trend: Array<{ date: number; leads: number }>;
  recentLeads: LeadEntry[];
};

const FALLBACK_DETAIL: UiDetail = createFallbackDetail();

type Metric = {
  id: string;
  label: string;
  value: string;
  helper?: string;
};

type TrendPoint = {
  label: string;
  leads: number;
};

type LeadEntry = {
  id: string;
  name: string;
  email: string | null;
  capturedAt: number;
  leadScore: number | string | null;
  intent: 'high' | 'medium' | 'low' | 'unknown';
};

export default function QuizDetailPage() {
  const params = useParams<{ quizId?: Id<'quizzes'> }>();
  const quizId = params.quizId;

  const detail = useQuery(api.quizzes.queries.getQuizDetail, quizId ? { quizId } : 'skip');

  const uiDetail = useMemo(() => mapDetail(detail), [detail]);
  const metrics = buildMetrics(uiDetail.metrics);
  const trend = buildTrend(uiDetail.trend);
  const leads = uiDetail.recentLeads;

  // Show loading skeleton while query is pending
  if (detail === undefined) {
    return (
      <UniversalMainPadding className="py-10">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 pb-16">
          <QuizDetailSkeleton />
        </div>
      </UniversalMainPadding>
    );
  }

  return (
    <UniversalMainPadding className="py-10">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 pb-16">
        <OverviewSection overview={uiDetail.quiz} quizIdParam={quizId} />
        <MetricsSection metrics={metrics} />
        <PerformanceSection data={trend} />
        <RecentLeadsSection leads={leads} quizIdParam={quizId} />
        <DangerZone />
      </div>
    </UniversalMainPadding>
  );
}

function OverviewSection({
  overview,
  quizIdParam,
}: {
  overview: {
    title: string;
    purpose: string;
    status: 'active' | 'draft';
    updatedAt: number;
    liveUrl: string | null;
  };
  quizIdParam: Id<'quizzes'> | undefined;
}) {
  const previewHref = quizIdParam ? `/quiz/${quizIdParam}/preview` : '#';
  const editHref = quizIdParam ? `/quiz/${quizIdParam}/edit` : '#';

  return (
    <Card className="border-border/50 bg-card/80 shadow-sm">
      <CardContent className="flex flex-col gap-6 p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <Badge
                variant="secondary"
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-semibold',
                  overview.status === 'active'
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-100'
                    : 'bg-muted text-muted-foreground'
                )}
              >
                {overview.status === 'active' ? 'Active' : 'Draft'}
              </Badge>
              <div className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                <TimerReset className="size-3.5" />
                Updated {formatRelative(overview.updatedAt)}
              </div>
            </div>
            <div className="space-y-3">
              <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
                {overview.title}
              </h1>
              <p className="text-muted-foreground text-base leading-relaxed md:text-lg">
                {overview.purpose}
              </p>
            </div>
            {overview.liveUrl ? (
              <a
                href={overview.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm font-medium text-primary transition hover:underline"
              >
                {overview.liveUrl}
                <ArrowUpRight className="size-3.5" />
              </a>
            ) : null}
          </div>
          <div className="flex flex-shrink-0 flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <Button variant="outline" className="gap-2" asChild={true}>
              <Link to={previewHref}>
                <Eye className="size-4" />
                Preview
              </Link>
            </Button>
            <Button className="gap-2" asChild={true}>
              <Link to={editHref}>
                <Pencil className="size-4" />
                Edit quiz
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function MetricsSection({ metrics }: { metrics: Metric[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {metrics.map(metric => (
        <Card
          key={metric.id}
          className="border-border/40 bg-card/70 shadow-sm transition hover:border-border/80"
        >
          <CardContent className="flex flex-col gap-3 p-6">
            <span className="text-xs font-medium tracking-[0.12em] text-muted-foreground">
              {metric.label}
            </span>
            <span className="text-3xl font-semibold tracking-tight">{metric.value}</span>
            {metric.helper ? (
              <span className="text-sm text-muted-foreground">{metric.helper}</span>
            ) : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function PerformanceSection({ data }: { data: TrendPoint[] }) {
  return (
    <Card className="border-border/50 bg-card/80 shadow-sm">
      <CardHeader className="flex flex-col gap-1.5 p-6 pb-2">
        <CardTitle className="text-base font-semibold">Performance (last 7 days)</CardTitle>
        <CardDescription>Leads captured for this quiz over the past week.</CardDescription>
      </CardHeader>
      <CardContent className="h-[280px] px-3 pb-8 pt-2 sm:px-8">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ left: 12, right: 12, top: 12, bottom: 16 }}>
            <defs>
              <linearGradient id="quiz-detail-trend" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-chart-1)" stopOpacity={0.25} />
                <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--color-border)" strokeDasharray="4 4" vertical={false} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tick={{ fill: 'var(--color-muted-foreground)', fontSize: 12 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tick={{ fill: 'var(--color-muted-foreground)', fontSize: 12 }}
            />
            <Tooltip
              cursor={{ stroke: 'var(--color-chart-1)', strokeDasharray: '4 4' }}
              contentStyle={{
                background: 'var(--color-card)',
                border: '1px solid var(--color-border)',
                borderRadius: '0.75rem',
                boxShadow: 'var(--shadow-md)',
                color: 'var(--color-foreground)',
              }}
              labelStyle={{ color: 'var(--color-muted-foreground)' }}
              formatter={value => [`${value as number} leads`, '']}
            />
            <Area
              type="monotone"
              dataKey="leads"
              stroke="var(--color-chart-1)"
              strokeWidth={2}
              fill="url(#quiz-detail-trend)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

function RecentLeadsSection({
  leads,
  quizIdParam,
}: {
  leads: LeadEntry[];
  quizIdParam: Id<'quizzes'> | undefined;
}) {
  const leadsHref = quizIdParam ? `/leads?quizId=${encodeURIComponent(quizIdParam)}` : '/leads';

  return (
    <Card className="border-border/50 bg-card/80 shadow-sm">
      <CardHeader className="flex flex-col gap-1.5 p-6 pb-2">
        <CardTitle className="text-base font-semibold">Recent leads</CardTitle>
        <CardDescription>Latest submissions captured by this quiz.</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableBody>
            {leads.map(lead => (
              <TableRow key={lead.id} className="border-border/50 border-t">
                <TableCell className="align-top">
                  <div className="space-y-1">
                    <p className="text-sm font-medium leading-tight text-foreground">{lead.name}</p>
                    <p className="text-xs text-muted-foreground">{lead.email ?? '—'}</p>
                  </div>
                </TableCell>
                <TableCell className="align-top">
                  <span className="text-xs text-muted-foreground">
                    Captured {formatRelative(lead.capturedAt)}
                  </span>
                </TableCell>
                <TableCell className="align-top text-right">
                  <span className="text-sm font-semibold text-foreground">
                    {formatLeadScore(lead.leadScore)}
                  </span>
                  <span
                    className={cn(
                      'ml-2 rounded-full px-2 py-0.5 text-xs font-medium',
                      lead.intent === 'high' && 'bg-emerald-100 text-emerald-700',
                      lead.intent === 'medium' && 'bg-amber-100 text-amber-700',
                      lead.intent === 'low' && 'bg-muted text-muted-foreground',
                      lead.intent === 'unknown' && 'bg-muted text-muted-foreground'
                    )}
                  >
                    {formatLeadIntent(lead.intent)}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
      <div className="flex items-center justify-end px-6 pb-6 pt-4">
        {/* TODO: Build /leads page with quizId filtering before enabling this entry point. */}
        <Link
          to={leadsHref}
          className="inline-flex items-center gap-2 text-sm font-medium text-primary transition hover:underline"
        >
          View all leads for this quiz
          <ArrowUpRight className="size-3.5" />
        </Link>
      </div>
    </Card>
  );
}

function DangerZone() {
  return (
    <Card className="border-border/60 bg-card shadow-sm">
      <CardHeader className="gap-2 p-6 pb-3">
        <CardTitle className="text-base font-semibold">Danger zone</CardTitle>
        <CardDescription className="text-sm text-muted-foreground">
          Deleting this quiz will permanently remove analytics and lead capture. This cannot be
          undone.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6 pt-0">
        <AlertDialog>
          <AlertDialogTrigger asChild={true}>
            <Button
              variant="outline"
              className="text-red-500 font-light hover:bg-red-400 hover:text-white"
            >
              Delete quiz
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this quiz?</AlertDialogTitle>
              <AlertDialogDescription>
                Archiving quizzes is coming soon. For now, deletion is unavailable.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() =>
                  toast.warning("Quiz deletion isn't available yet", {
                    description:
                      'Archiving quizzes is coming soon. For now you can deactivate releases from the editor.',
                  })
                }
              >
                Understood
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}

function mapDetail(detail: QuizDetailResponse | null | undefined): UiDetail {
  if (!detail) {
    return FALLBACK_DETAIL;
  }

  const recentLeads = detail.recentLeads.slice(0, 10).map(lead => ({
    id: String(lead.id),
    name: lead.name,
    email: lead.email ?? null,
    capturedAt: lead.capturedAt,
    leadScore: lead.leadScore ?? null,
    intent: lead.intent ?? 'unknown',
  }));

  return {
    quiz: {
      title: detail.quiz.title,
      purpose: detail.quiz.purpose,
      status: detail.quiz.status,
      updatedAt: detail.quiz.updatedAt,
      liveUrl: detail.quiz.liveUrl,
    },
    metrics: {
      leads: detail.metrics.leads,
      averageLeadScore: detail.metrics.averageLeadScore,
    },
    trend: detail.trend,
    recentLeads,
  };
}

function buildMetrics(metrics: UiDetail['metrics']): Metric[] {
  const leadCount = metrics.leads;
  const averageLeadScore = metrics.averageLeadScore;
  const averageLeadScoreDisplay = formatAverageLeadScore(averageLeadScore);
  const averageLeadScoreValue = averageLeadScoreDisplay === '' ? '—' : averageLeadScoreDisplay;

  return [
    {
      id: 'leads',
      label: 'Leads',
      value: NUMBER_FORMATTER.format(leadCount),
      helper: 'Total captured so far',
    },
    {
      id: 'averageLeadScore',
      label: 'Average lead score',
      value: averageLeadScoreValue,
      helper: 'Based on captured leads',
    },
    {
      id: 'impressions',
      label: 'Impressions',
      value: '3,483',
      helper: 'Hard-coded until tracking ships',
    },
    {
      id: 'avgCompletionTime',
      label: 'Avg. completion time',
      value: '3m 25s',
      helper: 'Hard-coded placeholder',
    },
  ];
}

function buildTrend(trend: UiDetail['trend']): TrendPoint[] {
  const source = trend.length > 0 ? trend : FALLBACK_DETAIL.trend;
  return source.map(entry => ({
    label: formatTrendLabel(entry.date),
    leads: entry.leads,
  }));
}

function formatRelative(timestamp: number) {
  const now = Date.now();
  const diffMs = now - timestamp;
  const diffMinutes = Math.round(diffMs / (1000 * 60));

  if (diffMinutes < 60) {
    return `${diffMinutes} min ago`;
  }
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} hr${diffHours === 1 ? '' : 's'} ago`;
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

function formatTrendLabel(date: number) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(date));
}

function formatLeadScore(score: LeadEntry['leadScore']): string {
  if (score === null) {
    return '—';
  }
  if (typeof score === 'number') {
    return NUMBER_FORMATTER.format(Math.round(score));
  }
  return score;
}

function formatLeadIntent(intent: LeadEntry['intent']) {
  if (intent === 'high') return 'High intent';
  if (intent === 'medium') return 'Medium intent';
  if (intent === 'low') return 'Low intent';
  return 'Intent pending';
}

function createFallbackDetail(): UiDetail {
  const baseDate = truncateToDay(Date.UTC(2025, 1, 18));
  const sampleCounts = [172, 181, 194, 188, 205, 198, 214];
  const trend = sampleCounts.map((count, index) => ({
    date: baseDate - (6 - index) * DAY_MS,
    leads: count,
  }));

  const recentLeads: LeadEntry[] = [
    {
      id: 'lead-1',
      name: 'Alex Johnson',
      email: 'alex.johnson@nimbuslabs.com',
      capturedAt: Date.parse('2025-02-18T19:15:00.000Z'),
      leadScore: 86,
      intent: 'high',
    },
    {
      id: 'lead-2',
      name: 'Priya Shah',
      email: 'priya.shah@signalworks.io',
      capturedAt: Date.parse('2025-02-18T18:42:00.000Z'),
      leadScore: 79,
      intent: 'medium',
    },
    {
      id: 'lead-3',
      name: 'Mateo Garcia',
      email: 'mateo.garcia@horizonops.com',
      capturedAt: Date.parse('2025-02-18T17:55:00.000Z'),
      leadScore: 91,
      intent: 'high',
    },
    {
      id: 'lead-4',
      name: 'Sofia Kim',
      email: 'sofia.kim@atlasrobotics.ai',
      capturedAt: Date.parse('2025-02-18T16:30:00.000Z'),
      leadScore: 74,
      intent: 'medium',
    },
    {
      id: 'lead-5',
      name: 'Jordan Lee',
      email: 'jordan.lee@crescentventures.co',
      capturedAt: Date.parse('2025-02-18T15:12:00.000Z'),
      leadScore: 67,
      intent: 'low',
    },
    {
      id: 'lead-6',
      name: 'Taylor Morgan',
      email: 'taylor.morgan@northwindmedia.com',
      capturedAt: Date.parse('2025-02-18T14:22:00.000Z'),
      leadScore: 83,
      intent: 'high',
    },
    {
      id: 'lead-7',
      name: 'Amelia Fischer',
      email: 'amelia.fischer@brightside.ai',
      capturedAt: Date.parse('2025-02-18T13:48:00.000Z'),
      leadScore: 71,
      intent: 'medium',
    },
    {
      id: 'lead-8',
      name: 'Morgan Adeyemi',
      email: 'morgan.adeyemi@automationblueprint.io',
      capturedAt: Date.parse('2025-02-18T12:40:00.000Z'),
      leadScore: 90,
      intent: 'high',
    },
    {
      id: 'lead-9',
      name: 'Noah Patel',
      email: 'noah.patel@lighthousecrm.app',
      capturedAt: Date.parse('2025-02-18T11:55:00.000Z'),
      leadScore: 77,
      intent: 'medium',
    },
    {
      id: 'lead-10',
      name: 'Jade Olsen',
      email: 'jade.olsen@embeddedwidget.io',
      capturedAt: Date.parse('2025-02-18T10:15:00.000Z'),
      leadScore: 63,
      intent: 'low',
    },
  ];

  return {
    quiz: {
      title: 'Discover Your Convergence Potential',
      purpose:
        'Pinpoint your go-to-market readiness and surface the quickest wins for pipeline growth.',
      liveUrl: 'https://quiz.tryaery.com/discover-your-convergence-potential',
      status: 'active',
      updatedAt: Date.parse('2025-02-18T21:10:00.000Z'),
    },
    metrics: {
      leads: 1082,
      averageLeadScore: 84,
    },
    trend,
    recentLeads,
  } satisfies UiDetail;
}

function truncateToDay(timestamp: number) {
  return Math.floor(timestamp / DAY_MS) * DAY_MS;
}

function QuizDetailSkeleton() {
  return (
    <>
      {/* Overview Skeleton */}
      <Card className="border-border/50 bg-card/80 shadow-sm">
        <CardContent className="flex flex-col gap-6 p-8">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="space-y-5 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <Skeleton className="h-6 w-16 rounded-full" />
                <Skeleton className="h-4 w-32" />
              </div>
              <div className="space-y-3">
                <Skeleton className="h-10 w-3/4" />
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-2/3" />
              </div>
              <Skeleton className="h-4 w-48" />
            </div>
            <div className="flex flex-shrink-0 flex-col items-stretch gap-3 sm:flex-row sm:items-center">
              <Skeleton className="h-10 w-28" />
              <Skeleton className="h-10 w-28" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Metrics Skeleton */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map(i => (
          <Card key={i} className="border-border/40 bg-card/70 shadow-sm">
            <CardContent className="flex flex-col gap-3 p-6">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-9 w-20" />
              <Skeleton className="h-4 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Performance Chart Skeleton */}
      <Card className="border-border/50 bg-card/80 shadow-sm">
        <CardHeader className="flex flex-col gap-1.5 p-6 pb-2">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent className="h-[280px] px-3 pb-8 pt-2 sm:px-8">
          <Skeleton className="h-full w-full" />
        </CardContent>
      </Card>

      {/* Recent Leads Skeleton */}
      <Card className="border-border/50 bg-card/80 shadow-sm">
        <CardHeader className="flex flex-col gap-1.5 p-6 pb-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-56" />
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border/50">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="flex items-center justify-between gap-4 p-6">
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-48" />
                </div>
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-6 w-20" />
              </div>
            ))}
          </div>
        </CardContent>
        <div className="flex items-center justify-end px-6 pb-6 pt-4">
          <Skeleton className="h-4 w-48" />
        </div>
      </Card>

      {/* Danger Zone Skeleton */}
      <Card className="border-border/60 bg-card shadow-sm">
        <CardHeader className="gap-2 p-6 pb-3">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-4 w-full" />
        </CardHeader>
        <CardContent className="p-6 pt-0">
          <Skeleton className="h-10 w-32" />
        </CardContent>
      </Card>
    </>
  );
}
