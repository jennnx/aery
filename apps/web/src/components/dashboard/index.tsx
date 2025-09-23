import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import { Badge } from '@aery/ui/components/badge';
import { Progress } from '@aery/ui/components/progress';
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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@aery/ui/components/accordion';
import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { cn } from '@aery/ui/lib/utils';
import { useMemo, useState } from 'react';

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
        <KPIHero />
        <FunnelOverview />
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

function KPIHero() {
  // Dummy values
  const leads = 76;
  const starts = 120;
  const completions = 90;
  const completionRate = Math.round((completions / Math.max(1, starts)) * 100);
  const qualified = 34;
  const qualifiedPct = Math.round((qualified / Math.max(1, leads)) * 100);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <KpiTile title="Leads (MTD)" value={leads.toLocaleString()} />
      <KpiTile title="Quiz starts (MTD)" value={starts.toLocaleString()} />
      <KpiTile title="Completion rate (MTD)" value={`${completionRate}%`} />
      <KpiTile title="Qualified lead % (MTD)" value={`${qualifiedPct}%`} />
    </div>
  );
}

function KpiTile({ title, value }: { title: string; value: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-muted-foreground text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-semibold tracking-tight">{value}</div>
      </CardContent>
    </Card>
  );
}

function FunnelOverview() {
  // Placeholder per spec
  return (
    <Accordion type="single" collapsible defaultValue="funnel">
      <AccordionItem value="funnel">
        <AccordionTrigger className="rounded-t-xl px-4 py-3 text-left">
          <div className="text-sm font-medium">Funnel overview (MTD)</div>
        </AccordionTrigger>
        <AccordionContent>
          <Card className="rounded-t-none">
            <CardContent>
              <div className="text-muted-foreground rounded border p-6 text-sm">
                Stepped funnel placeholder — visitors → starts → completions →
                leads
              </div>
            </CardContent>
          </Card>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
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
        <Histogram data={data} qualifiedThreshold={threshold} />
      </CardContent>
    </Card>
  );
}

function Histogram({
  data,
  qualifiedThreshold,
}: {
  data: Array<{ x0: number; x1: number; count: number }>;
  qualifiedThreshold: number;
}) {
  const max = Math.max(...data.map(d => d.count), 1);
  return (
    <div className="relative flex h-40 items-end gap-1">
      {data.map((d, i) => (
        <div
          key={i}
          className="group flex h-full flex-1 flex-col items-center justify-end"
        >
          <div
            className="bg-primary/70 w-full rounded-t"
            style={{ height: `${(d.count / max) * 100}%` }}
            title={`${d.count} leads`}
          />
          <div className="text-muted-foreground mt-1 text-[10px]">
            {d.x0}-{d.x1}
          </div>
        </div>
      ))}
      <div className="text-muted-foreground absolute h-40 w-full">
        <div
          className="border-primary/40 absolute inset-y-0 border-l"
          style={{ left: `${qualifiedThreshold}%` }}
          title={`Qualified threshold: ${qualifiedThreshold}`}
        />
      </div>
    </div>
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
          <div className="text-muted-foreground mt-4 text-xs">
            Daily leads (MTD) — sparkline placeholder
          </div>
          <div className="bg-muted/40 mt-1 h-16 w-full rounded" />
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
          <div className="text-muted-foreground mt-2 text-xs">
            Daily credits burn (MTD) — line chart placeholder
          </div>
          <div className="bg-muted/40 mt-1 h-16 w-full rounded" />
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
            <button className="text-blue-600">Open mapping</button>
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
    <div className="flex items-center justify-between rounded border p-3">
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
