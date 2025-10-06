import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from 'convex/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@aery/ui/components/table';
import { api } from '@aery/backend/_generated/api';

import type { DashboardDateRangeValue } from '../lib/dashboard-date-range-options';
import { formatDateTime } from '../lib/utils';

type Props = {
  range: DashboardDateRangeValue;
};

export function DashboardRecentLeadsTable({ range }: Props) {
  const timeZoneOffsetMinutes = useMemo(
    () => new Date().getTimezoneOffset(),
    []
  );

  const [cursor, setCursor] = useState<string | null>(null);
  const [cursorHistory, setCursorHistory] = useState<Array<string | null>>([]);

  useEffect(() => {
    setCursor(null);
    setCursorHistory([]);
  }, [range, timeZoneOffsetMinutes]);

  const queryArgs = useMemo(() => {
    const paginationOpts = cursor ? { numItems: 10, cursor } : { numItems: 10 };

    return {
      range,
      timeZoneOffsetMinutes,
      paginationOpts,
    };
  }, [range, timeZoneOffsetMinutes, cursor]);

  const countArgs = useMemo(
    () => ({
      range,
      timeZoneOffsetMinutes,
    }),
    [range, timeZoneOffsetMinutes]
  );

  const result = useQuery(api.leads.queries.getRecentLeads, queryArgs);
  const totalCount = useQuery(api.leads.queries.countRecentLeads, countArgs);

  const isLoading = result === undefined;
  const rows = result?.leads ?? [];
  const canGoForward =
    result?.continueCursor !== null && result?.continueCursor !== undefined;
  const canGoBack = cursorHistory.length > 0;

  const currentPage = cursorHistory.length + 1;
  const totalPages =
    totalCount !== undefined ? Math.ceil(totalCount / 10) : currentPage;

  const renderLeadName = (row: (typeof rows)[number]) => {
    if (row.fullName && row.fullName.trim().length > 0) return row.fullName;
    const combined = [row.firstName, row.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();
    if (combined.length > 0) return combined;
    if (row.email && row.email.trim().length > 0) return row.email;
    return 'Unknown lead';
  };

  return (
    <Card className="border-border/50 bg-card/80 ring-border/40 flex h-full flex-col border shadow-sm ring-1">
      <CardHeader className="gap-2 px-8 pt-10 pb-4">
        <CardTitle className="">Recent leads</CardTitle>
        <CardDescription className="sr-only">
          The latest submissions within this date range
        </CardDescription>
      </CardHeader>
      <CardContent className="px-6 pt-2 pb-10 sm:px-8">
        <Table>
          <TableHeader>
            <TableRow className="border-b-0">
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Quiz</TableHead>
              <TableHead>Lead score</TableHead>
              <TableHead>Submitted</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 11 }).map((_, index) => (
                <TableRow
                  key={`recent-leads-skeleton-${index}`}
                  className="last:border-0"
                >
                  {[160, 200, 180, 80, 140].map((width, i) => (
                    <TableCell key={i} className="py-4">
                      <div
                        className="bg-muted/40 h-4 animate-pulse rounded"
                        style={{ width }}
                      />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-muted-foreground py-10 text-center text-sm"
                >
                  No leads captured in this range yet.
                </TableCell>
              </TableRow>
            ) : (
              rows.map(row => (
                <TableRow key={row.leadId} className="last:border-0">
                  <TableCell className="py-4 text-left">
                    {renderLeadName(row)}
                  </TableCell>
                  <TableCell className="text-muted-foreground py-4 text-left">
                    {row.email ?? '—'}
                  </TableCell>
                  <TableCell className="py-4 text-left">
                    <Link
                      to={`/quizzes/${row.quizId}`}
                      className="text-primary transition hover:underline"
                    >
                      {row.quizTitle}
                    </Link>
                  </TableCell>
                  <TableCell className="py-4 text-left">
                    {row.leadScore === null ? '—' : `${row.leadScore}%`}
                  </TableCell>
                  <TableCell className="text-muted-foreground py-4 text-left">
                    {formatDateTime(row.createdAt)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
      <CardFooter className="flex items-center justify-end gap-16 px-8 pt-0 pb-8">
        <span className="text-muted-foreground text-sm">
          Page {currentPage} of {totalPages}
        </span>
        <div className="border-border/50 inline-flex overflow-hidden rounded-md border">
          <button
            type="button"
            onClick={() => {
              setCursorHistory(prev => {
                if (prev.length === 0) {
                  setCursor(null);
                  return prev;
                }
                const nextHistory = [...prev];
                const previousCursor = nextHistory.pop() ?? null;
                setCursor(previousCursor);
                return nextHistory;
              });
            }}
            disabled={!canGoBack || isLoading}
            className="hover:bg-muted/50 border-border/50 flex h-8 w-8 items-center justify-center border-r transition disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (!result?.continueCursor) return;
              setCursorHistory(prev => [...prev, cursor]);
              setCursor(result.continueCursor);
            }}
            disabled={!canGoForward || isLoading}
            className="hover:bg-muted/50 flex h-8 w-8 items-center justify-center transition disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </CardFooter>
    </Card>
  );
}
