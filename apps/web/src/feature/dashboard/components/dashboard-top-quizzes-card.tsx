import { useMemo } from 'react';
import { useQuery } from 'convex/react';

import {
  Card,
  CardContent,
  CardDescription,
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

type Props = {
  range: DashboardDateRangeValue;
};

export function DashboardTopQuizzesCard({ range }: Props) {
  const timeZoneOffsetMinutes = useMemo(
    () => new Date().getTimezoneOffset(),
    []
  );
  const topQuizzes = useQuery(api.leads.queries.getTopQuizzes, {
    range,
    timeZoneOffsetMinutes,
  });

  const isLoading = topQuizzes === undefined;
  const rows = topQuizzes ?? [];

  return (
    <Card className="border-border/50 bg-card/80 ring-border/40 flex h-full flex-col rounded-3xl border shadow-sm ring-1">
      <CardHeader className="gap-2 px-8 pt-10 pb-4">
        <CardTitle className="">Top performing quizzes</CardTitle>
        <CardDescription className="sr-only">
          Performance summary of leading quizzes
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1 px-6 pt-2 pb-10 sm:px-8">
        <Table>
          <TableHeader>
            <TableRow className="border-b-0">
              <TableHead className="">Quiz</TableHead>
              <TableHead className="">Leads</TableHead>
              <TableHead className="">Impressions</TableHead>
              <TableHead className="">Avg. lead score</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <TableRow
                  key={`top-quizzes-skeleton-${index}`}
                  className="last:border-0"
                >
                  <TableCell className="py-4">
                    <div className="bg-muted/40 h-4 w-48 animate-pulse rounded" />
                  </TableCell>
                  <TableCell className="py-4">
                    <div className="bg-muted/40 h-4 w-20 animate-pulse rounded" />
                  </TableCell>
                  <TableCell className="py-4">
                    <div className="bg-muted/40 h-4 w-24 animate-pulse rounded" />
                  </TableCell>
                  <TableCell className="py-4">
                    <div className="bg-muted/40 h-4 w-16 animate-pulse rounded" />
                  </TableCell>
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="text-muted-foreground py-10 text-center text-sm"
                >
                  No quiz activity in this range yet.
                </TableCell>
              </TableRow>
            ) : (
              rows.map(row => (
                <TableRow key={row.quizId} className="last:border-0">
                  <TableCell className="text-foreground py-4 text-left">
                    {row.title}
                  </TableCell>
                  <TableCell className="py-4 text-left">
                    {row.leads.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-muted-foreground py-4 text-left">
                    {row.impressions.toLocaleString()}
                  </TableCell>
                  <TableCell className="py-4 text-left">
                    {row.averageLeadScore.toFixed(1)}%
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
