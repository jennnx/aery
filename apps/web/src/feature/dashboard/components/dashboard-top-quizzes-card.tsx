import { api } from '@aery/backend/_generated/api';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@aery/ui/components/table';
import { useQuery } from 'convex/react';
import { ArrowUpRight } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';

import type { DashboardDateRangeValue } from '../lib/dashboard-date-range-options';
import { formatAverageLeadScore } from '../lib/format-average-lead-score';

type Props = {
  range: DashboardDateRangeValue;
};

export function DashboardTopQuizzesCard({ range }: Props) {
  const timeZoneOffsetMinutes = useMemo(() => new Date().getTimezoneOffset(), []);
  const topQuizzes = useQuery(api.leads.queries.getTopQuizzes, {
    range,
    timeZoneOffsetMinutes,
  });

  const isLoading = topQuizzes === undefined;
  const rows = topQuizzes ?? [];

  const skeletonIds = useMemo(() => Array.from({ length: 3 }, (_, i) => `skeleton-${i}`), []);

  return (
    <div className="flex h-full flex-col">
      <div className="mb-4">
        <h3 className="text-base font-medium text-foreground">Top performing quizzes</h3>
      </div>

      <div className="flex-1 overflow-hidden rounded-xl border border-border/60 bg-card/80">
        <Table>
          <TableHeader>
            <TableRow className="border-border/40 hover:bg-transparent">
              <TableHead className="h-12 px-5 text-xs font-medium text-muted-foreground">
                Quiz
              </TableHead>
              <TableHead className="h-12 px-5 text-xs font-medium text-muted-foreground">
                Leads
              </TableHead>
              <TableHead className="h-12 px-5 text-xs font-medium text-muted-foreground">
                Views
              </TableHead>
              <TableHead className="h-12 px-5 text-xs font-medium text-muted-foreground">
                Score
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              skeletonIds.map(id => (
                <TableRow key={id} className="border-border/40 last:border-0">
                  <TableCell className="px-5 py-4">
                    <div className="h-4 w-32 animate-pulse rounded bg-muted/40" />
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <div className="h-4 w-8 animate-pulse rounded bg-muted/40" />
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <div className="h-4 w-10 animate-pulse rounded bg-muted/40" />
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <div className="h-4 w-8 animate-pulse rounded bg-muted/40" />
                  </TableCell>
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={4}
                  className="px-5 py-12 text-center text-sm text-muted-foreground"
                >
                  No quiz activity in this range yet.
                </TableCell>
              </TableRow>
            ) : (
              rows.map(row => (
                <TableRow
                  key={row.quizId}
                  className="group cursor-pointer border-border/40 transition-colors last:border-0 hover:bg-muted/30"
                >
                  <TableCell className="px-5 py-4">
                    <Link
                      to={`/quizzes/${row.quizId}`}
                      className="flex items-center gap-2 text-sm font-medium text-foreground transition-colors group-hover:text-primary"
                    >
                      <span className="line-clamp-1">{row.title}</span>
                      <ArrowUpRight className="size-3.5 shrink-0 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                    </Link>
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm font-medium tabular-nums text-foreground">
                    {row.leads.toLocaleString()}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm tabular-nums text-muted-foreground">
                    {row.impressions.toLocaleString()}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm font-medium tabular-nums text-foreground">
                    {formatAverageLeadScore(row.averageLeadScore)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
