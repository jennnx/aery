import { api } from '@aery/backend/_generated/api';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import { useQuery } from 'convex/react';
import { ArrowUpRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { LeadsDataTable } from '@/components/leads-data-table';
import { useAuthState } from '@/hooks/use-auth-state';
import type { DashboardDateRangeValue } from '../lib/dashboard-date-range-options';

type Props = {
  range: DashboardDateRangeValue;
};

export function DashboardRecentLeadsTable({ range }: Props) {
  const timeZoneOffsetMinutes = useMemo(() => new Date().getTimezoneOffset(), []);

  const { activeBusinessProfileId } = useAuthState();

  const [currentPage, setCurrentPage] = useState(1);
  const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);

  const queryArgs = activeBusinessProfileId
    ? {
        range,
        timeZoneOffsetMinutes,
        paginationOpts: { numItems: 10, cursor: cursors[currentPage - 1] },
        businessProfileId: activeBusinessProfileId,
      }
    : 'skip';

  const countArgs = activeBusinessProfileId
    ? {
        range,
        timeZoneOffsetMinutes,
        businessProfileId: activeBusinessProfileId,
      }
    : 'skip';

  const result = useQuery(api.leads.queries.getRecentLeads, queryArgs);
  const totalCount = useQuery(api.leads.queries.countRecentLeads, countArgs);

  // Update cursor history when we get a new continuation cursor
  useEffect(() => {
    if (result?.continueCursor && currentPage === cursors.length) {
      setCursors(prev => [...prev, result.continueCursor ?? undefined]);
    }
  }, [result?.continueCursor, currentPage, cursors.length]);

  // Reset pagination when range changes
  // biome-ignore lint/correctness/useExhaustiveDependencies: We want to reset when range changes
  useEffect(() => {
    setCurrentPage(1);
    setCursors([undefined]);
  }, [range]);

  const isLoading = result === undefined;
  const leads = result?.leads ?? [];
  const canNextPage = result?.isDone === false;
  const canPreviousPage = currentPage > 1;

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  return (
    <Card className="border-border/50 bg-card/80 ring-border/40 flex h-full flex-col border shadow-sm ring-1">
      <CardHeader className="gap-2 px-8 pt-10 pb-4">
        <CardTitle>Recent leads</CardTitle>
        <CardDescription>Latest submissions within this date range</CardDescription>
      </CardHeader>
      <CardContent className="px-6 pt-2 pb-6 sm:px-8">
        <LeadsDataTable
          leads={leads}
          isLoading={isLoading}
          enablePagination={true}
          currentPage={currentPage}
          totalCount={totalCount}
          canPreviousPage={canPreviousPage}
          canNextPage={canNextPage}
          onPageChange={handlePageChange}
        />
      </CardContent>
      <CardFooter className="flex items-center justify-end px-8 pt-0 pb-8">
        <Link
          to="/leads"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary transition hover:underline"
        >
          View all leads
          <ArrowUpRight className="size-3.5" />
        </Link>
      </CardFooter>
    </Card>
  );
}
