import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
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
        <HeaderDateRange />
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

function HeaderDateRange() {
  return (
    <div className="flex items-center justify-end">
      <div className="text-muted-foreground text-xs">MTD (fixed)</div>
    </div>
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
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <MetricCard
        title="Leads (MTD)"
        value={last(dailySeries).toLocaleString()}
        delta={delta(dailySeries)}
        data={dailySeries}
        seriesKey="leads"
        color="hsl(var(--primary))"
      />
      <MetricCard
        title="Quiz starts (MTD)"
        value={last(startSeries).toLocaleString()}
        delta={delta(startSeries)}
        data={startSeries}
        seriesKey="starts"
        color="#6366f1"
      />
      <MetricCard
        title="Completion rate (MTD)"
        value={`${last(completionSeries)}%`}
        delta={delta(completionSeries)}
        data={completionSeries}
        seriesKey="completion"
        color="#22c55e"
      />
      <MetricCard
        title="Qualified lead % (MTD)"
        value={`${last(qualifiedPctSeries)}%`}
        delta={delta(qualifiedPctSeries)}
        data={qualifiedPctSeries}
        seriesKey="qualified"
        color="#f59e0b"
      />
    </div>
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
  const deltaColor =
    delta !== undefined && delta >= 0 ? 'text-emerald-600' : 'text-rose-600';
  const deltaPrefix = delta !== undefined && delta >= 0 ? '+' : '';
  return (
    <Card className="relative overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="text-muted-foreground text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline justify-between">
          <div className="text-3xl font-semibold tracking-tight">{value}</div>
          {typeof delta === 'number' && (
            <div className={cn('text-sm font-medium', deltaColor)}>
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
    <Card>
      <CardHeader>
        <CardTitle>Daily leads</CardTitle>
      </CardHeader>
      <CardContent>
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
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Lead Quality (MTD)</span>
          <div className="flex items-center gap-2">
            <Badge
              className={cn(
                'cursor-pointer',
                !showQualifiedOnly && 'ring-primary/30 ring-2'
              )}
              variant="secondary"
              onClick={() => setShowQualifiedOnly(false)}
            >
              All leads
            </Badge>
            <Badge
              className={cn(
                'cursor-pointer',
                showQualifiedOnly && 'ring-primary/30 ring-2'
              )}
              variant="secondary"
              onClick={() => setShowQualifiedOnly(true)}
            >
              Qualified only
            </Badge>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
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
        bucket: { label: 'Leads', color: 'hsl(var(--primary))' },
        threshold: {
          label: 'Qualified',
          color: 'hsl(var(--muted-foreground))',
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
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Lead Explorer</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-4">
          <Input
            placeholder="Search…"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <div className="flex items-center gap-2">
            <label className="text-sm">Qualified</label>
            <Select.Root
              value={qualified}
              onValueChange={v => setQualified(v as typeof qualified)}
            >
              <Select.Trigger />
              <Select.Content>
                <Select.Item value="all">All</Select.Item>
                <Select.Item value="Y">Y</Select.Item>
                <Select.Item value="N">N</Select.Item>
              </Select.Content>
            </Select.Root>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm">Score</label>
            <Input
              type="number"
              className="w-20"
              value={scoreRange[0]}
              onChange={e =>
                setScoreRange([Number(e.target.value) || 0, scoreRange[1]])
              }
            />
            <span className="text-muted-foreground text-xs">to</span>
            <Input
              type="number"
              className="w-20"
              value={scoreRange[1]}
              onChange={e =>
                setScoreRange([scoreRange[0], Number(e.target.value) || 100])
              }
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm">Quiz</label>
            <Select.Root
              value={quizFilter}
              onValueChange={v => setQuizFilter(v)}
            >
              <Select.Trigger />
              <Select.Content>
                <Select.Item value="all">All</Select.Item>
                <Select.Item value="Product Fit">Product Fit</Select.Item>
                <Select.Item value="Pricing Helper">Pricing Helper</Select.Item>
              </Select.Content>
            </Select.Root>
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
    <div>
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
              className="cursor-pointer"
              onClick={() => setOpenId(r.id)}
            >
              <TableCell>{new Date(r.ts).toLocaleString()}</TableCell>
              <TableCell>{r.nameOrEmail}</TableCell>
              <TableCell>{r.source ?? '-'}</TableCell>
              <TableCell>{r.quiz}</TableCell>
              <TableCell>{r.score}</TableCell>
              <TableCell>
                <Checkbox checked={r.qualified} disabled />
              </TableCell>
              <TableCell>
                <span className="text-blue-600">Open</span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableCaption>Most recent 50 (MTD)</TableCaption>
      </Table>

      <Sheet open={!!openId} onOpenChange={o => !o && setOpenId(null)}>
        <SheetContent side="right" className="w-full sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>Replay</SheetTitle>
          </SheetHeader>
          <div className="mt-4 space-y-3">
            <div className="text-muted-foreground text-sm">
              Conversational replay placeholder with captured answers.
            </div>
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
      <Card>
        <CardHeader>
          <CardTitle>Leads this month</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-2 text-sm">
            <span className="font-medium">{consumed}</span> / {planCap}
          </div>
          <Progress value={percent} />
          <div className="text-muted-foreground mt-2 text-xs">
            Resets on Oct 1
          </div>
          <div className="text-muted-foreground mt-4 mb-1 text-xs">
            Daily leads (MTD)
          </div>
          <ChartContainer
            config={{ leads: { label: 'Leads', color: 'hsl(var(--primary))' } }}
            className="aspect-[5/1] h-20"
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
              <XAxis dataKey="date" hide />
              <YAxis hide />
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
      <Card>
        <CardHeader>
          <CardTitle>Credits</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-semibold">
            {creditsRemaining.toLocaleString()}
          </div>
          <div className="text-muted-foreground mt-2 mb-1 text-xs">
            Daily credits burn (MTD)
          </div>
          <ChartContainer
            config={{
              ideation: { label: 'Ideation', color: 'hsl(var(--primary))' },
              edits: { label: 'Edits', color: '#10b981' },
              runtime: { label: 'Runtime', color: '#f59e0b' },
            }}
            className="aspect-[5/2] h-28"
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
                content={props => (
                  <ChartLegendContent
                    // Fix: ensure payload is mutable array for recharts type compatibility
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
            Legend: Ideation / Edits / Runtime — 10 / 24 / 5
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function CRMSync() {
  return (
    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>CRM sync</CardTitle>
        </CardHeader>
        <CardContent>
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
          <div className="mt-4 flex gap-2 text-sm">
            <button className="hover:bg-muted rounded-md border px-3 py-1.5 text-blue-600 transition-colors">
              Open mapping
            </button>
            <button className="hover:bg-muted rounded-md border px-3 py-1.5 text-blue-600 transition-colors">
              View logs
            </button>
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
  const color =
    status === 'ok'
      ? 'bg-green-500'
      : status === 'warning'
        ? 'bg-yellow-500'
        : 'bg-red-500';
  return (
    <div className="hover:bg-muted/40 flex items-center justify-between rounded border p-3 transition-colors">
      <div className="flex items-center gap-2">
        <span className={cn('inline-block size-2 rounded-full', color)} />
        <span className="text-sm font-medium">{name}</span>
      </div>
      <div className="text-right text-xs">
        <div className="text-muted-foreground">Last sync {lastSync}</div>
        <div>
          Events synced (24h): <span className="font-medium">{events}</span>
        </div>
        <div>
          Failures (24h): <span className="font-medium">{failures}</span>{' '}
          <button className="text-blue-600">View errors</button>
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
