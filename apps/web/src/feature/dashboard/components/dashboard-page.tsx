import {
  Card,
  CardContent,
  CardHeader,
  CardDescription,
  CardTitle,
} from '@aery/ui/components/card';
import { Button } from '@aery/ui/components/button';
import { Badge } from '@aery/ui/components/badge';
import { Progress } from '@aery/ui/components/progress';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@aery/ui/components/chart';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@aery/ui/components/table';
import { Select } from '@aery/ui/components/select';
import { Input } from '@aery/ui/components/input';
import { Checkbox } from '@aery/ui/components/checkbox';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@aery/ui/components/sheet';
import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { cn } from '@aery/ui/lib/utils';
import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from 'recharts';

type LeadRow = {
  id: string;
  ts: string;
  nameOrEmail: string;
  source?: string;
  quiz: string;
  score: number;
  qualified: boolean;
};

const DUMMY_LEADS: Array<LeadRow> = Array.from({ length: 50 }, (_, i) => ({
  id: `lead_${i}`,
  ts: new Date(Date.now() - i * 60 * 60 * 1000).toISOString(),
  nameOrEmail: i % 3 === 0 ? `user${i}@example.com` : `User ${i}`,
  source: i % 4 === 0 ? 'Website' : i % 4 === 1 ? 'Ads' : undefined,
  quiz: i % 2 === 0 ? 'Product Fit' : 'Pricing Helper',
  score: Math.floor(Math.random() * 100),
  qualified: i % 3 === 0,
}));

export default function Dashboard() {
  return (
    <UniversalMainPadding>
      <div className="flex w-full flex-col gap-6 py-4">
        <DashboardHeader />
        <MetricHero />
        <DailyLeadsChart />
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <LeadExplorer />
            <UsageAndLimits />
            <CRMSync />
          </div>
          <div className="xl:col-span-1">
            <LeadQuality />
          </div>
        </div>
      </div>
    </UniversalMainPadding>
  );
}

function DashboardHeader() {
  const [range, setRange] = useState('mtd');

  return (
    <section className="border-border/60 bg-card/80 ring-border/40 rounded-3xl border p-6 shadow-sm ring-1 backdrop-blur">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <Badge
            variant="outline"
            className="border-primary/40 bg-primary/10 text-primary w-fit text-xs font-semibold tracking-wide uppercase"
          >
            Analytics overview
          </Badge>
          <div className="space-y-1">
            <h1 className="text-foreground text-3xl font-semibold tracking-tight">
              Dashboard
            </h1>
            <p className="text-muted-foreground text-sm">
              Monitor quiz performance, lead quality, and sync health at a
              glance.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="border-border/70 bg-muted/40 flex items-center gap-3 rounded-full border px-4 py-2 shadow-inner">
            <span className="text-muted-foreground text-[11px] font-semibold tracking-[0.2em] uppercase">
              Range
            </span>
            <Select.Root value={range} onValueChange={value => setRange(value)}>
              <Select.Trigger className="min-w-[160px] bg-transparent text-sm font-medium" />
              <Select.Content>
                <Select.Item value="mtd">Month to date</Select.Item>
                <Select.Item value="7d">Last 7 days</Select.Item>
                <Select.Item value="30d">Last 30 days</Select.Item>
                <Select.Item value="qtd">Quarter to date</Select.Item>
              </Select.Content>
            </Select.Root>
          </div>
          <Button variant="outline" size="sm" className="h-9 px-4">
            Export CSV
          </Button>
        </div>
      </div>
    </section>
  );
}

function MetricHero() {
  const dailySeries = useMemo(() => generateSeries(24, 60, 140), []);
  const startSeries = useMemo(() => generateSeries(24, 100, 200), []);
  const completionSeries = useMemo(() => generateSeries(24, 70, 160), []);
  const qualifiedPctSeries = useMemo(() => generateSeries(24, 40, 90), []);

  const last = (s: Array<{ x: number; y: number }>) => s[s.length - 1]?.y ?? 0;
  const delta = (s: Array<{ x: number; y: number }>) =>
    Math.round(((last(s) - (s[0]?.y ?? 1)) / Math.max(1, s[0]?.y ?? 1)) * 100);

  return (
    <section className="border-border/60 bg-card/80 space-y-6 rounded-3xl border p-6 shadow-sm">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-foreground text-2xl font-semibold tracking-tight">
            Funnel health
          </h2>
          <p className="text-muted-foreground text-sm">
            Key conversion signals across your quizzes for the selected range.
          </p>
        </div>
        <Badge
          variant="secondary"
          className="border-secondary/40 bg-secondary/20 text-secondary-foreground w-fit border"
        >
          Live refresh
        </Badge>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Leads (MTD)"
          value={last(dailySeries).toLocaleString()}
          delta={delta(dailySeries)}
          data={dailySeries}
          seriesKey="leads"
          color="hsl(var(--chart-1))"
        />
        <MetricCard
          title="Quiz starts (MTD)"
          value={last(startSeries).toLocaleString()}
          delta={delta(startSeries)}
          data={startSeries}
          seriesKey="starts"
          color="hsl(var(--chart-2))"
        />
        <MetricCard
          title="Completion rate (MTD)"
          value={`${last(completionSeries)}%`}
          delta={delta(completionSeries)}
          data={completionSeries}
          seriesKey="completion"
          color="hsl(var(--chart-3))"
        />
        <MetricCard
          title="Qualified lead % (MTD)"
          value={`${last(qualifiedPctSeries)}%`}
          delta={delta(qualifiedPctSeries)}
          data={qualifiedPctSeries}
          seriesKey="qualified"
          color="hsl(var(--chart-4))"
        />
      </div>
    </section>
  );
}

function MetricCard({
  title,
  value,
  delta,
  data,
  seriesKey,
  color,
}: {
  title: string;
  value: string;
  delta?: number;
  data: Array<{ x: number; y: number }>;
  seriesKey: string;
  color: string;
}) {
  const deltaPrefix = delta !== undefined && delta >= 0 ? '+' : '';
  const deltaStyle =
    delta !== undefined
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
              {deltaPrefix}
              {delta}%
            </div>
          )}
        </div>
        <div className="mt-3">
          <ChartContainer
            config={{ [seriesKey]: { label: title, color } }}
            className="aspect-[5/1] h-16"
          >
            <AreaChart data={data}>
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
              <XAxis dataKey="x" hide />
              <YAxis hide />
              <Area
                type="monotone"
                dataKey="y"
                stroke={`var(--color-${seriesKey})`}
                fill={`url(#${seriesKey}-fill)`}
                strokeWidth={2}
                isAnimationActive={false}
                name={seriesKey}
              />
            </AreaChart>
          </ChartContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function DailyLeadsChart() {
  const data = useMemo(() => generateDailyLeads(30), []);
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
        <ChartContainer
          config={{ leads: { label: 'Leads', color: 'hsl(var(--primary))' } }}
          className="aspect-[16/7]"
        >
          <LineChart data={data}>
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
      </CardContent>
    </Card>
  );
}

function LeadQuality() {
  const [showQualifiedOnly, setShowQualifiedOnly] = useState(false);
  const threshold = 70;
  const scores = useMemo(() => DUMMY_LEADS.map(l => l.score), []);
  const buckets = useMemo(() => makeHistogram(scores, 10), [scores]);
  const bucketsQualified = useMemo(
    () =>
      makeHistogram(
        DUMMY_LEADS.filter(l => l.qualified).map(l => l.score),
        10
      ),
    []
  );
  const data = showQualifiedOnly ? bucketsQualified : buckets;

  return (
    <Card className="border-border/60 bg-card/90 border shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-foreground flex items-center justify-between text-lg font-semibold">
          <span>Lead quality</span>
          <div className="flex items-center gap-2">
            <Badge
              className={cn(
                'border-border/60 bg-background/70 cursor-pointer border shadow-sm transition',
                !showQualifiedOnly && 'ring-primary/30 ring-2'
              )}
              variant="secondary"
              onClick={() => setShowQualifiedOnly(false)}
            >
              All leads
            </Badge>
            <Badge
              className={cn(
                'border-border/60 bg-background/70 cursor-pointer border shadow-sm transition',
                showQualifiedOnly && 'ring-primary/30 ring-2'
              )}
              variant="secondary"
              onClick={() => setShowQualifiedOnly(true)}
            >
              Qualified only
            </Badge>
          </div>
        </CardTitle>
        <CardDescription>
          Score distribution compared with your qualification threshold.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        <QualityBarChart data={data} qualifiedThreshold={threshold} />
      </CardContent>
    </Card>
  );
}

function QualityBarChart({
  data,
  qualifiedThreshold,
}: {
  data: Array<{ x0: number; x1: number; count: number }>;
  qualifiedThreshold: number;
}) {
  const points = useMemo(
    () =>
      data.map(d => ({
        x: d.x0 + (d.x1 - d.x0) / 2,
        count: d.count,
      })),
    [data]
  );

  return (
    <ChartContainer
      config={{
        bucket: { label: 'Leads', color: 'hsl(var(--chart-2))' },
        threshold: {
          label: 'Qualified',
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
          domain={[0, 100]}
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
          x={qualifiedThreshold}
          stroke="var(--color-threshold)"
          strokeDasharray="3 3"
        />
      </BarChart>
    </ChartContainer>
  );
}

function makeHistogram(values: Array<number>, buckets: number) {
  const width = Math.ceil(100 / buckets);
  const out: Array<{ x0: number; x1: number; count: number }> = [];
  for (let i = 0; i < buckets; i++) {
    const x0 = i * width;
    const x1 = Math.min(100, x0 + width);
    const count = values.filter(v => v >= x0 && v < x1).length;
    out.push({ x0, x1, count });
  }
  return out;
}

function LeadExplorer() {
  const [query, setQuery] = useState('');
  const [qualified, setQualified] = useState<'all' | 'Y' | 'N'>('all');
  const [scoreRange, setScoreRange] = useState<[number, number]>([0, 100]);
  const [quizFilter, setQuizFilter] = useState<string>('all');
  const filtered = useMemo(() => {
    return DUMMY_LEADS.filter(l => {
      if (
        query &&
        !`${l.nameOrEmail}`.toLowerCase().includes(query.toLowerCase())
      )
        return false;
      if (qualified !== 'all' && (qualified === 'Y') !== l.qualified)
        return false;
      if (l.score < scoreRange[0] || l.score > scoreRange[1]) return false;
      if (quizFilter !== 'all' && l.quiz !== quizFilter) return false;
      return true;
    });
  }, [query, qualified, scoreRange, quizFilter]);

  return (
    <Card className="border-border/60 bg-card/90 border shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-foreground text-lg font-semibold">
          Lead explorer
        </CardTitle>
        <CardDescription>
          Inspect the latest leads, filter by intent signals, and launch
          conversational replays.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="border-border/60 bg-muted/20 mb-6 rounded-2xl border p-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="flex flex-col gap-2">
              <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                Search
              </span>
              <Input
                placeholder="Search by name or email"
                value={query}
                onChange={e => setQuery(e.target.value)}
                className="h-10"
              />
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                Qualified
              </span>
              <Select.Root
                value={qualified}
                onValueChange={v => setQualified(v as typeof qualified)}
              >
                <Select.Trigger className="bg-background/70" />
                <Select.Content>
                  <Select.Item value="all">All</Select.Item>
                  <Select.Item value="Y">Qualified</Select.Item>
                  <Select.Item value="N">Unqualified</Select.Item>
                </Select.Content>
              </Select.Root>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                Score range
              </span>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <Input
                  type="number"
                  className="h-10"
                  value={scoreRange[0]}
                  onChange={e =>
                    setScoreRange([Number(e.target.value) || 0, scoreRange[1]])
                  }
                />
                <span className="text-muted-foreground text-xs">to</span>
                <Input
                  type="number"
                  className="h-10"
                  value={scoreRange[1]}
                  onChange={e =>
                    setScoreRange([
                      scoreRange[0],
                      Number(e.target.value) || 100,
                    ])
                  }
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                Quiz
              </span>
              <Select.Root
                value={quizFilter}
                onValueChange={v => setQuizFilter(v)}
              >
                <Select.Trigger className="bg-background/70" />
                <Select.Content>
                  <Select.Item value="all">All</Select.Item>
                  <Select.Item value="Product Fit">Product Fit</Select.Item>
                  <Select.Item value="Pricing Helper">
                    Pricing Helper
                  </Select.Item>
                </Select.Content>
              </Select.Root>
            </div>
          </div>
        </div>

        <ExplorerTable rows={filtered} />
      </CardContent>
    </Card>
  );
}

function ExplorerTable({ rows }: { rows: Array<LeadRow> }) {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <div className="border-border/60 bg-background overflow-hidden rounded-2xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Timestamp</TableHead>
            <TableHead>Name/Email</TableHead>
            <TableHead>Source</TableHead>
            <TableHead>Quiz</TableHead>
            <TableHead>Score</TableHead>
            <TableHead>Qualified</TableHead>
            <TableHead>Replay</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(r => (
            <TableRow
              key={r.id}
              className="hover:bg-muted/40 cursor-pointer transition-colors"
              onClick={() => setOpenId(r.id)}
            >
              <TableCell className="text-muted-foreground">
                {new Date(r.ts).toLocaleString()}
              </TableCell>
              <TableCell className="text-foreground font-medium">
                {r.nameOrEmail}
              </TableCell>
              <TableCell>{r.source ?? '—'}</TableCell>
              <TableCell>{r.quiz}</TableCell>
              <TableCell>{r.score}</TableCell>
              <TableCell>
                <Checkbox checked={r.qualified} disabled />
              </TableCell>
              <TableCell>
                <Button
                  variant="link"
                  size="sm"
                  className="px-0 text-sm"
                  onClick={() => setOpenId(r.id)}
                >
                  Open
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableCaption>Most recent 50 captured this month</TableCaption>
      </Table>

      <Sheet open={!!openId} onOpenChange={o => !o && setOpenId(null)}>
        <SheetContent side="right" className="bg-card/95 w-full sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>Replay</SheetTitle>
          </SheetHeader>
          <div className="mt-4 space-y-3">
            <p className="text-muted-foreground text-sm">
              Conversational replay placeholder with captured answers.
            </p>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function UsageAndLimits() {
  const consumed = 76;
  const planCap = 100;
  const percent = Math.min(100, Math.round((consumed / planCap) * 100));
  const creditsRemaining = 4200;
  const dailyLeads = useMemo(() => generateDailyLeads(30), []);
  const creditsBurn = useMemo(() => generateMultiSeries(30), []);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Card className="border-border/60 bg-card/90 h-full border shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-foreground text-lg font-semibold">
            Leads this month
          </CardTitle>
          <CardDescription>
            Track captured leads against your plan capacity.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="text-muted-foreground mb-3 text-sm">
            <span className="text-foreground font-semibold">{consumed}</span> /{' '}
            {planCap} leads
          </div>
          <Progress value={percent} className="h-2" />
          <div className="text-muted-foreground mt-2 text-xs">
            Resets on Oct 1
          </div>
          <div className="text-muted-foreground mt-6 mb-2 text-xs font-medium tracking-wide uppercase">
            Daily leads trend
          </div>
          <ChartContainer
            config={{ leads: { label: 'Leads', color: 'hsl(var(--chart-1))' } }}
            className="aspect-[5/2]"
          >
            <AreaChart data={dailyLeads}>
              <defs>
                <linearGradient id="leads-fill" x1="0" x2="0" y1="0" y2="1">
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
                fill="url(#leads-fill)"
                strokeWidth={2}
              />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>
      <Card className="border-border/60 bg-card/90 h-full border shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-foreground text-lg font-semibold">
            Credits
          </CardTitle>
          <CardDescription>
            Monitor how AI actions are consuming your monthly credits.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="text-foreground text-3xl font-semibold">
            {creditsRemaining.toLocaleString()}
          </div>
          <div className="text-muted-foreground mt-2 mb-2 text-xs font-medium tracking-wide uppercase">
            Daily burn (MTD)
          </div>
          <ChartContainer
            config={{
              ideation: { label: 'Ideation', color: 'hsl(var(--chart-2))' },
              edits: { label: 'Edits', color: 'hsl(var(--chart-3))' },
              runtime: { label: 'Runtime', color: 'hsl(var(--chart-4))' },
            }}
            className="aspect-[5/2]"
          >
            <LineChart data={creditsBurn}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date" tickLine={false} axisLine={false} hide />
              <YAxis tickLine={false} axisLine={false} width={24} hide />
              <ChartTooltip
                content={props => <ChartTooltipContent {...props} />}
              />
              <ChartLegend
                verticalAlign="top"
                wrapperStyle={{ paddingBottom: '0.5rem' }}
                content={props => (
                  <ChartLegendContent
                    {...props}
                    payload={props.payload ? [...props.payload] : undefined}
                  />
                )}
              />
              <Line
                type="monotone"
                dataKey="ideation"
                stroke="var(--color-ideation)"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="edits"
                stroke="var(--color-edits)"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="runtime"
                stroke="var(--color-runtime)"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ChartContainer>
          <div className="text-muted-foreground mt-3 text-xs">
            Ideation / Edits / Runtime — 10 / 24 / 5 sessions yesterday
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function CRMSync() {
  return (
    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
      <Card className="border-border/60 bg-card/90 border shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-foreground text-lg font-semibold">
            CRM sync
          </CardTitle>
          <CardDescription>
            Ensure downstream systems stay aligned with your latest leads.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="space-y-3">
            <DestinationRow
              name="HubSpot"
              status="ok"
              lastSync="2h ago"
              events={54}
              failures={1}
            />
            <DestinationRow
              name="Salesforce"
              status="warning"
              lastSync="5h ago"
              events={31}
              failures={0}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <Button variant="outline" size="sm" className="border-border/70">
              Open mapping
            </Button>
            <Button variant="ghost" size="sm" className="text-primary">
              View logs
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function DestinationRow({
  name,
  status,
  lastSync,
  events,
  failures,
}: {
  name: string;
  status: 'ok' | 'warning' | 'error';
  lastSync: string;
  events: number;
  failures: number;
}) {
  const tone =
    status === 'ok'
      ? 'var(--chart-3)'
      : status === 'warning'
        ? 'var(--chart-4)'
        : 'var(--destructive)';
  return (
    <div className="hover:bg-muted/40 border-border/60 bg-background/70 flex items-center justify-between rounded-xl border p-3 transition-colors">
      <div className="flex items-center gap-2">
        <span
          className="inline-block size-2 rounded-full"
          style={{ backgroundColor: tone }}
        />
        <span className="text-foreground text-sm font-medium">{name}</span>
      </div>
      <div className="text-muted-foreground text-right text-xs">
        <div>Last sync {lastSync}</div>
        <div>
          Events synced (24h):{' '}
          <span className="text-foreground font-medium">{events}</span>
        </div>
        <div className="flex items-center justify-end gap-1">
          <span>
            Failures (24h):{' '}
            <span className="text-foreground font-medium">{failures}</span>
          </span>
          <Button variant="link" size="sm" className="px-0 text-xs">
            View errors
          </Button>
        </div>
      </div>
    </div>
  );
}

// ---------- Helpers (dummy series) ----------
function generateSeries(
  points: number,
  min: number,
  max: number
): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  let value = Math.floor((min + max) / 2);
  for (let i = 0; i < points; i++) {
    const drift = Math.floor((Math.random() - 0.45) * (max - min) * 0.05);
    value = Math.max(min, Math.min(max, value + drift));
    out.push({ x: i, y: value });
  }
  return out;
}

function generateDailyLeads(
  days: number
): Array<{ date: string; leads: number }> {
  const today = new Date();
  const out: Array<{ date: string; leads: number }> = [];
  let base = 40 + Math.floor(Math.random() * 40);
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    base = Math.max(20, base + Math.floor((Math.random() - 0.5) * 12));
    out.push({ date: formatShort(d), leads: base });
  }
  return out;
}

function generateMultiSeries(days: number): Array<{
  date: string;
  ideation: number;
  edits: number;
  runtime: number;
}> {
  const today = new Date();
  const out: Array<{
    date: string;
    ideation: number;
    edits: number;
    runtime: number;
  }> = [];
  let i = 12;
  let e = 24;
  let r = 8;
  for (let dIx = days - 1; dIx >= 0; dIx--) {
    const d = new Date(today);
    d.setDate(today.getDate() - dIx);
    i = Math.max(4, i + Math.floor((Math.random() - 0.5) * 4));
    e = Math.max(8, e + Math.floor((Math.random() - 0.5) * 6));
    r = Math.max(2, r + Math.floor((Math.random() - 0.5) * 3));
    out.push({ date: formatShort(d), ideation: i, edits: e, runtime: r });
  }
  return out;
}

function formatShort(d: Date): string {
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
