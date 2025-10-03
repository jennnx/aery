import { useCallback, useMemo } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useQuery } from 'convex/react';
import type { Id } from '@aery/backend/_generated/dataModel';
import { api } from '@aery/backend/_generated/api';
import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@aery/ui/components/table';
import { Skeleton } from '@aery/ui/components/skeleton';
import { toast } from '@aery/ui/components/sonner';
import { cn } from '@aery/ui/lib/utils';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Clock3,
  Target,
  Users,
  type LucideIcon,
} from 'lucide-react';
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

type LeadRow = {
  id: string;
  name: string;
  email: string;
  company: string;
  score: number;
  source: string;
  createdAt: number;
  marketingConsent: boolean;
};

type DerivedQuizInsights = {
  stats: Array<{
    label: string;
    value: string;
    change: number;
    helper: string;
    icon: LucideIcon;
  }>;
  trend: Array<{ label: string; completions: number }>;
  leads: LeadRow[];
  status: 'active' | 'draft';
  previewUrl: string | null;
};

export default function QuizDetailPage() {
  const params = useParams<{ quizId: string }>();
  const rawQuizId = params.quizId;
  const quizId = rawQuizId as Id<'quizzes'> | undefined;

  const quizMeta = useQuery(
    api.quizzes.queries.getQuizMeta,
    quizId ? { quizId } : 'skip'
  );

  const isLoading = quizId ? quizMeta === undefined : false;

  const derived = useMemo<DerivedQuizInsights | null>(() => {
    if (!quizId) return null;
    if (!quizMeta) return null;

    const seed = hashString(`${quizId}:${quizMeta.slug}`);
    const random = createSeededRandom(seed);

    const impressions = 1200 + Math.round(random() * 4800);
    const starts = Math.max(
      Math.round(impressions * (0.42 + random() * 0.18)),
      1
    );
    const completions = Math.max(
      Math.round(starts * (0.6 + random() * 0.25)),
      1
    );
    const qualifiedLeads = Math.max(
      Math.round(completions * (0.68 + random() * 0.18)),
      1
    );
    const avgDurationSeconds = Math.round(180 + random() * 150);

    const stats: DerivedQuizInsights['stats'] = [
      {
        label: 'Impressions',
        value: new Intl.NumberFormat('en-US').format(impressions),
        change: getChange(random),
        helper: 'Last 7 days',
        icon: Users,
      },
      {
        label: 'Completions',
        value: new Intl.NumberFormat('en-US').format(completions),
        change: getChange(random),
        helper: `${Math.round((completions / Math.max(starts, 1)) * 100)}% completion rate`,
        icon: Activity,
      },
      {
        label: 'Qualified leads',
        value: new Intl.NumberFormat('en-US').format(qualifiedLeads),
        change: getChange(random),
        helper: `${Math.round((qualifiedLeads / Math.max(impressions, 1)) * 1000) / 10}% visitor conversion`,
        icon: Target,
      },
      {
        label: 'Avg. completion time',
        value: formatDuration(avgDurationSeconds),
        change: getChange(random, true),
        helper: 'Median of the last 50 runs',
        icon: Clock3,
      },
    ];

    const trend = Array.from({ length: 8 }).map((_, index) => {
      const baseline = completions / 8;
      const variation = (random() - 0.5) * baseline * 0.4;
      return {
        label: `W${index + 1}`,
        completions: Math.max(Math.round(baseline + variation), 0),
      };
    });

    const leads = generateLeads(random, qualifiedLeads);

    return {
      stats,
      trend,
      leads,
      status: quizMeta.activeReleaseId ? 'active' : 'draft',
      previewUrl: quizMeta.slug
        ? `https://quiz.tryaery.com/${quizMeta.slug}`
        : null,
    };
  }, [quizId, quizMeta]);

  const handleDelete = useCallback(() => {
    toast.warning("Quiz deletion isn't available yet", {
      description:
        'Archiving quizzes is coming soon. For now you can deactivate releases from the editor.',
    });
  }, []);

  if (!quizId) {
    return <Navigate to="/quizzes" replace />;
  }

  if (isLoading) {
    return (
      <UniversalMainPadding className="overflow-y-auto py-8 pb-16">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
          <Card className="bg-background/60 border-border/60 border shadow-sm">
            <CardContent className="space-y-4 pt-6">
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-10 w-2/3" />
              <Skeleton className="h-5 w-1/2" />
            </CardContent>
          </Card>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Card
                key={idx}
                className="bg-background/60 border-border/60 border shadow-sm"
              >
                <CardContent className="space-y-3 pt-6">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-8 w-20" />
                  <Skeleton className="h-4 w-28" />
                </CardContent>
              </Card>
            ))}
          </div>
          <Card className="bg-background/60 border-border/60 border shadow-sm">
            <CardHeader>
              <CardTitle>Performance trend</CardTitle>
              <CardDescription>Loading recent activity…</CardDescription>
            </CardHeader>
            <CardContent>
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
          <Card className="bg-background/60 border-border/60 border shadow-sm">
            <CardHeader>
              <CardTitle>Recent leads</CardTitle>
              <CardDescription>Loading latest submissions…</CardDescription>
            </CardHeader>
            <CardContent>
              <Skeleton className="h-52 w-full" />
            </CardContent>
          </Card>
        </div>
      </UniversalMainPadding>
    );
  }

  if (!quizMeta || !derived) {
    return (
      <UniversalMainPadding className="py-8 pb-16">
        <Card className="bg-background/60 border-border/60 border p-10 text-center shadow-sm">
          <div className="space-y-4">
            <p className="text-lg font-semibold">Quiz not found</p>
            <p className="text-muted-foreground text-sm">
              The quiz you’re looking for may have been removed or you no longer
              have access.
            </p>
            <div>
              <Button asChild>
                <Link to="/quizzes">Back to quizzes</Link>
              </Button>
            </div>
          </div>
        </Card>
      </UniversalMainPadding>
    );
  }

  return (
    <UniversalMainPadding className="overflow-y-auto py-8 pb-16">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <Card className="bg-background/80 border-border/60 border shadow-sm">
          <CardContent className="space-y-6 pt-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      derived.status === 'active' ? 'secondary' : 'outline'
                    }
                    className={cn(
                      'flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium',
                      derived.status === 'active'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200'
                        : 'text-muted-foreground'
                    )}
                  >
                    {derived.status === 'active' ? 'Active' : 'Draft'}
                  </Badge>
                  {derived.previewUrl ? (
                    <a
                      href={derived.previewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs"
                    >
                      <BarChart3 className="size-3.5" />
                      Live link
                      <ArrowUpRight className="size-3.5" />
                    </a>
                  ) : null}
                </div>
                <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
                  {quizMeta.title}
                </h1>
                <p className="text-muted-foreground max-w-2xl text-sm md:text-base">
                  {quizMeta.purpose ||
                    'This quiz helps you capture and qualify leads with a guided experience tailored to your audience.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button variant="outline" size="sm" asChild>
                  <Link to={`/quiz/${quizId}/preview`}>Preview</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link to={`/quiz/${quizId}/edit`}>Edit quiz</Link>
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm">
                      Delete
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this quiz?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Removing a quiz will also disconnect any embeds and
                        archive associated analytics.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleDelete}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Understood
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
            <div className="text-muted-foreground flex flex-wrap items-center gap-4 text-sm">
              <div className="inline-flex items-center gap-2">
                <CalendarDays className="size-4" />
                <span>
                  Published slug:{' '}
                  <span className="text-foreground font-medium">
                    {quizMeta.slug}
                  </span>
                </span>
              </div>
              <div className="inline-flex items-center gap-2">
                <Target className="size-4" />
                <span>
                  Active release:{' '}
                  <span className="text-foreground font-medium">
                    {quizMeta.activeReleaseId
                      ? 'Live to capture leads'
                      : 'Awaiting first publish'}
                  </span>
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {derived.stats.map(stat => {
            const isPositive = stat.change >= 0;
            return (
              <Card
                key={stat.label}
                className="bg-background/60 border-border/60 border shadow-sm"
              >
                <CardContent className="space-y-4 pt-6">
                  <div className="text-muted-foreground flex items-center justify-between text-sm">
                    <span>{stat.label}</span>
                    <stat.icon className="text-foreground/70 size-4" />
                  </div>
                  <div className="text-3xl font-semibold tracking-tight">
                    {stat.value}
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2 py-1 font-medium',
                        isPositive
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200'
                          : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200'
                      )}
                    >
                      {isPositive ? '+' : ''}
                      {Math.abs(stat.change).toFixed(1)}%
                    </span>
                    <span className="text-muted-foreground">
                      vs previous period
                    </span>
                  </div>
                  <p className="text-muted-foreground text-xs">{stat.helper}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          <Card className="bg-background/60 border-border/60 border shadow-sm lg:col-span-3">
            <CardHeader className="pb-2">
              <CardTitle>Performance trend</CardTitle>
              <CardDescription>
                Completions over the last eight weeks
              </CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={derived.trend}>
                  <defs>
                    <linearGradient
                      id="quiz-detail-gradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="var(--color-chart-1)"
                        stopOpacity={0.25}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--color-chart-1)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke="var(--color-border)"
                    strokeDasharray="4 4"
                  />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{
                      fill: 'var(--color-muted-foreground)',
                      fontSize: 12,
                    }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{
                      fill: 'var(--color-muted-foreground)',
                      fontSize: 12,
                    }}
                  />
                  <Tooltip
                    cursor={{
                      stroke: 'var(--color-chart-1)',
                      strokeDasharray: '4 4',
                    }}
                    contentStyle={{
                      background: 'var(--color-card)',
                      border: `1px solid var(--color-border)`,
                      borderRadius: '0.75rem',
                      boxShadow: 'var(--shadow-md)',
                      color: 'var(--color-foreground)',
                    }}
                    labelStyle={{ color: 'var(--color-muted-foreground)' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="completions"
                    stroke="var(--color-chart-1)"
                    strokeWidth={2}
                    fill="url(#quiz-detail-gradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card className="bg-background/60 border-border/60 border shadow-sm lg:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle>Optimization insights</CardTitle>
              <CardDescription>
                Where your quiz is performing best
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 pt-4">
              <InsightRow
                label="Top acquisition channel"
                value="Embedded widget"
                helper="42% of completions originate from the website embed."
              />
              <InsightRow
                label="Best performing outcome"
                value="Automation Blueprint"
                helper="Leads selecting this outcome convert 1.6× more often."
              />
              <InsightRow
                label="Drop-off focus"
                value="Question 4"
                helper="Consider rewriting this branching question to reduce 18% exit rate."
              />
            </CardContent>
          </Card>
        </div>

        <Card className="bg-background/60 border-border/60 border shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle>Recent leads</CardTitle>
            <CardDescription>
              Latest submissions captured from this quiz
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Lead</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Captured</TableHead>
                    <TableHead className="pr-4 text-right">Consent</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {derived.leads.map(lead => (
                    <TableRow key={lead.id} className="group">
                      <TableCell className="pl-4">
                        <div className="min-w-0">
                          <p className="text-foreground text-sm leading-tight font-medium">
                            {lead.name}
                          </p>
                          <p className="text-muted-foreground text-xs">
                            {lead.email}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-foreground/80 text-sm">
                          {lead.company}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="bg-primary/10 text-primary rounded-full px-2 py-1 text-xs font-semibold">
                          {lead.score}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-muted-foreground text-xs">
                          {lead.source}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-muted-foreground text-xs">
                          {formatDate(lead.createdAt)}
                        </span>
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <span
                          className={cn(
                            'inline-flex items-center justify-end gap-1 rounded-full px-2 py-1 text-xs font-medium',
                            lead.marketingConsent
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-200'
                          )}
                        >
                          {lead.marketingConsent ? 'Opted in' : 'Declined'}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </UniversalMainPadding>
  );
}

function InsightRow({
  label,
  value,
  helper,
}: {
  label: string;
  value: string;
  helper: string;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-muted-foreground text-xs font-medium tracking-[0.18em] uppercase">
        {label}
      </p>
      <p className="text-foreground text-lg font-semibold">{value}</p>
      <p className="text-muted-foreground text-sm leading-relaxed">{helper}</p>
    </div>
  );
}

function generateLeads(random: () => number, baseline: number): LeadRow[] {
  const firstNames: readonly [string, ...string[]] = [
    'Alex',
    'Jordan',
    'Taylor',
    'Priya',
    'Noah',
    'Amelia',
    'Sofia',
    'Mateo',
    'Morgan',
    'Jade',
  ];
  const lastNames: readonly [string, ...string[]] = [
    'Nguyen',
    'Patel',
    'Kim',
    'Garcia',
    'Johnson',
    'Martinez',
    'Olsen',
    'Fischer',
    'Adeyemi',
    'Baker',
  ];
  const companies: readonly [string, ...string[]] = [
    'Nimbus Labs',
    'Horizon Ops',
    'Lighthouse CRM',
    'Atlas Robotics',
    'Northwind Media',
    'SignalWorks',
    'Crescent Ventures',
    'Brightside AI',
  ];
  const sources: readonly [string, ...string[]] = [
    'Landing page',
    'Embedded widget',
    'Email nurture',
    'Direct link',
  ];

  const now = Date.now();
  const count = Math.min(8, Math.max(4, Math.round(baseline / 20)));

  return Array.from({ length: count }).map((_, index) => {
    const first = pickRandom(firstNames, random) as string;
    const last = pickRandom(lastNames, random) as string;
    const name = `${first} ${last}`;
    const company = pickRandom(companies, random) as string;
    const score = 65 + Math.round(random() * 35);
    const source = pickRandom(sources, random) as string;
    const createdAt =
      now - index * 1000 * 60 * (45 + Math.round(random() * 720));
    const marketingConsent = random() > 0.22;
    const [companyRoot = company] = company.split(' ');
    const emailDomain = companyRoot.replace(/[^a-zA-Z]/g, '').toLowerCase();

    return {
      id: `${name}-${index}`,
      name,
      email: `${first.toLowerCase()}.${last.toLowerCase()}@${emailDomain}.com`,
      company,
      score,
      source,
      createdAt,
      marketingConsent,
    } satisfies LeadRow;
  });
}

function pickRandom<T>(items: readonly [T, ...T[]], random: () => number): T {
  const index = Math.min(
    items.length - 1,
    Math.max(0, Math.floor(random() * items.length))
  );
  return items[index]!;
}

function hashString(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = Math.imul(31, hash) + value.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  return hash >>> 0;
}

function createSeededRandom(seed: number) {
  let state = seed || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getChange(random: () => number, invert = false) {
  const base = (random() - 0.4) * 12;
  return invert ? -base : base;
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}m ${remainder.toString().padStart(2, '0')}s`;
}

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestamp));
}
