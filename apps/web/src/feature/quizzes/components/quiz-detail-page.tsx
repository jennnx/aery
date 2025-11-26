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
import { cn } from '@aery/ui/lib/utils';
import { useMutation, useQuery } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { ArrowUpRight, Eye, Pencil, Trash2 } from 'lucide-react';
import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router';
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
import { LeadsDataTable, type LeadTableRow } from '@/components/leads-data-table';
import { formatAverageLeadScore } from '@/feature/dashboard/lib/format-average-lead-score';
import { formatShortDuration } from '@/lib/format-duration';

const NUMBER_FORMATTER = new Intl.NumberFormat('en-US');

type QuizDetailResponse = FunctionReturnType<typeof api.quizzes.queries.getQuizDetail>;

type Metric = {
  id: string;
  label: string;
  value: string;
};

type TrendPoint = {
  label: string;
  leads: number;
};

export default function QuizDetailPage() {
  const params = useParams<{ quizId?: Id<'quizzes'> }>();
  const quizId = params.quizId;
  const navigate = useNavigate();

  const detail = useQuery(api.quizzes.queries.getQuizDetail, quizId ? { quizId } : 'skip');
  const deleteQuiz = useMutation(api.quizzes.mutations.deleteQuiz);

  // Show loading skeleton while query is pending or if no data
  if (detail === undefined || detail === null) {
    return (
      <div className="min-h-full bg-background">
        <UniversalMainPadding className="py-8 lg:py-12">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 pb-16">
            <QuizDetailSkeleton />
          </div>
        </UniversalMainPadding>
      </div>
    );
  }

  const metrics = buildMetrics(detail.metrics);
  const trend = buildTrend(detail.trend);

  return (
    <div className="min-h-full bg-background">
      <UniversalMainPadding className="py-8 lg:py-12">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 pb-16">
          <OverviewSection overview={detail.quiz} quizIdParam={quizId} />

          <div className="grid gap-10">
            <MetricsSection metrics={metrics} />
            <PerformanceSection data={trend} />
            <RecentLeadsSection leads={detail.recentLeads} quizIdParam={quizId} />

            <div className="pt-10 border-t border-border/40">
              <DangerZone
                quizId={quizId}
                onDelete={deleteQuiz}
                onDeleted={() => navigate('/quizzes')}
              />
            </div>
          </div>
        </div>
      </UniversalMainPadding>
    </div>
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
    <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
      <div className="space-y-4 md:max-w-2xl">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'flex items-center gap-2 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
              overview.status === 'active'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-300'
                : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300'
            )}
          >
            <span
              className={cn(
                'relative flex size-1.5 rounded-full',
                overview.status === 'active' ? 'bg-emerald-500' : 'bg-amber-500'
              )}
            >
              {overview.status === 'active' && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              )}
            </span>
            {overview.status === 'active' ? 'Live' : 'Draft'}
          </div>
          <span className="text-muted-foreground text-sm">
            Updated {formatRelative(overview.updatedAt)}
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{overview.title}</h1>
          <p className="text-muted-foreground text-lg leading-relaxed">{overview.purpose}</p>
        </div>

        {overview.liveUrl && (
          <a
            href={overview.liveUrl}
            target="_blank"
            rel="noreferrer"
            className="text-primary hover:text-primary/80 inline-flex items-center gap-1.5 text-sm font-medium transition-colors hover:underline underline-offset-4"
          >
            {overview.liveUrl}
            <ArrowUpRight className="size-3.5" />
          </a>
        )}
      </div>

      <div className="flex items-center gap-3">
        <Button variant="outline" className="h-9 gap-2 px-4 shadow-sm" asChild>
          <Link to={previewHref}>
            <Eye className="size-4" />
            Preview
          </Link>
        </Button>
        <Button className="h-9 gap-2 px-4 shadow-sm" asChild>
          <Link to={editHref}>
            <Pencil className="size-4" />
            Edit Quiz
          </Link>
        </Button>
      </div>
    </div>
  );
}

function MetricsSection({ metrics }: { metrics: Metric[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {metrics.map(metric => (
        <div
          key={metric.id}
          className="rounded-xl border border-border/40 bg-card/50 p-5 transition-colors hover:bg-card hover:shadow-sm"
        >
          <p className="text-muted-foreground text-sm font-medium mb-2">{metric.label}</p>
          <p className="text-2xl font-semibold tracking-tight text-foreground">{metric.value}</p>
        </div>
      ))}
    </div>
  );
}

function PerformanceSection({ data }: { data: TrendPoint[] }) {
  return (
    <Card className="border-border/40 shadow-sm">
      <CardHeader className="border-b border-border/40 p-6">
        <CardTitle className="text-base font-semibold">Performance</CardTitle>
        <CardDescription>Lead generation over the last 7 days.</CardDescription>
      </CardHeader>
      <CardContent className="p-6 pl-0">
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ left: 0, right: 12, top: 12, bottom: 0 }}>
              <defs>
                <linearGradient id="quiz-detail-trend" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="4 4"
                vertical={false}
                stroke="hsl(var(--border) / 0.5)"
              />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tickMargin={12}
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={12}
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                width={40}
              />
              <Tooltip
                cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 1, strokeDasharray: '4 4' }}
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  borderColor: 'hsl(var(--border))',
                  borderRadius: '0.5rem',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                  color: 'hsl(var(--foreground))',
                }}
                itemStyle={{ color: 'hsl(var(--foreground))' }}
                labelStyle={{ color: 'hsl(var(--muted-foreground))', marginBottom: '0.25rem' }}
                formatter={value => [`${value} leads`, '']}
              />
              <Area
                type="monotone"
                dataKey="leads"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                fill="url(#quiz-detail-trend)"
                activeDot={{ r: 4, strokeWidth: 0 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function RecentLeadsSection({
  leads,
  quizIdParam,
}: {
  leads: LeadTableRow[];
  quizIdParam: Id<'quizzes'> | undefined;
}) {
  const leadsHref = quizIdParam ? `/leads?quiz=${encodeURIComponent(quizIdParam)}` : '/leads';

  return (
    <Card className="border-border/40 shadow-sm overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border/40 p-6">
        <div className="space-y-1.5">
          <CardTitle className="text-base font-semibold">Recent Leads</CardTitle>
          <CardDescription>Latest submissions from this quiz.</CardDescription>
        </div>
        <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs font-medium" asChild>
          <Link to={leadsHref}>
            View All
            <ArrowUpRight className="size-3" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        <LeadsDataTable leads={leads} isLoading={false} enablePagination={false} />
      </CardContent>
    </Card>
  );
}

function DangerZone({
  quizId,
  onDelete,
  onDeleted,
}: {
  quizId: Id<'quizzes'> | undefined;
  onDelete: (args: {
    quizId: Id<'quizzes'>;
  }) => Promise<{ ok: true } | { ok: false; code: string; message?: string }>;
  onDeleted: () => void;
}) {
  const [isDeleting, setIsDeleting] = React.useState(false);

  const handleDelete = async () => {
    if (!quizId) return;

    setIsDeleting(true);
    try {
      const result = await onDelete({ quizId });
      if (result.ok) {
        toast.success('Quiz deleted successfully');
        onDeleted();
      } else {
        toast.error(result.message || 'Failed to delete quiz');
        setIsDeleting(false);
      }
    } catch {
      toast.error('An error occurred while deleting the quiz');
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-foreground/80 px-1">Advanced</h3>
      <Card className="border-red-200/40 bg-red-50/10 dark:border-red-900/20 dark:bg-red-950/5 shadow-none">
        <CardContent className="flex items-center justify-between p-6">
          <div className="space-y-1">
            <h4 className="text-sm font-medium text-foreground">Delete this quiz</h4>
            <p className="text-xs text-muted-foreground max-w-[240px]">
              This action cannot be undone. This will permanently delete the quiz and remove all
              associated data.
            </p>
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                disabled={isDeleting || !quizId}
              >
                <Trash2 className="mr-2 size-4" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this quiz?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will hide the quiz from your quiz list. Your leads and analytics will be
                  preserved, but the quiz will no longer be accessible to you or the public.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
                >
                  {isDeleting ? 'Deleting...' : 'Delete Quiz'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  );
}

function buildMetrics(metrics: NonNullable<QuizDetailResponse>['metrics']): Metric[] {
  const leadCount = metrics.leads;
  const averageLeadScore = metrics.averageLeadScore;
  const impressions = metrics.impressions ?? 0;
  const avgCompletionMs = metrics.avgCompletionMs ?? 0;

  const averageLeadScoreDisplay = formatAverageLeadScore(averageLeadScore);
  const averageLeadScoreValue = averageLeadScoreDisplay === '' ? '—' : averageLeadScoreDisplay;

  return [
    {
      id: 'leads',
      label: 'Leads Generated',
      value: NUMBER_FORMATTER.format(leadCount),
    },
    {
      id: 'averageLeadScore',
      label: 'Avg. Score',
      value: averageLeadScoreValue,
    },
    {
      id: 'impressions',
      label: 'Total Views',
      value: NUMBER_FORMATTER.format(impressions),
    },
    {
      id: 'avgCompletionTime',
      label: 'Completion Time',
      value: formatShortDuration(avgCompletionMs),
    },
  ];
}

function buildTrend(trend: NonNullable<QuizDetailResponse>['trend']): TrendPoint[] {
  return trend.map(entry => ({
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

function QuizDetailSkeleton() {
  return (
    <>
      {/* Overview Skeleton */}
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div className="space-y-4 w-full md:max-w-2xl">
          <div className="flex items-center gap-3">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-6 w-full" />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-28" />
        </div>
      </div>

      <div className="grid gap-10">
        {/* Metrics Skeleton */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="rounded-xl border border-border/40 bg-card/50 p-5">
              <Skeleton className="h-3 w-20 mb-2" />
              <Skeleton className="h-8 w-16" />
            </div>
          ))}
        </div>

        {/* Performance Chart Skeleton */}
        <Card className="border-border/40 shadow-sm">
          <CardHeader className="border-b border-border/40 p-6">
            <Skeleton className="h-5 w-32 mb-1.5" />
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent className="p-6">
            <Skeleton className="h-[300px] w-full" />
          </CardContent>
        </Card>

        {/* Recent Leads Skeleton */}
        <Card className="border-border/40 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/40 p-6">
            <div className="space-y-1.5">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-48" />
            </div>
            <Skeleton className="h-8 w-20" />
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border/40">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex items-center justify-between p-6">
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-40" />
                  </div>
                  <Skeleton className="h-8 w-24" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Danger Zone Skeleton */}
        <div className="pt-10 border-t border-border/40 space-y-4">
          <Skeleton className="h-4 w-20" />
          <Card className="border-border/40 shadow-none">
            <CardContent className="flex items-center justify-between p-6">
              <div className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </div>
              <Skeleton className="h-9 w-20" />
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
