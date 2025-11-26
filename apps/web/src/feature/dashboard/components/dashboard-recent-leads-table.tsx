import { api } from '@aery/backend/_generated/api';
import { useQuery } from 'convex/react';
import { ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { LeadsDataTable } from '@/components/leads-data-table';
import { useAppAuth } from '@/hooks/use-app-auth';
import type { DashboardDateRangeValue } from '../lib/dashboard-date-range-options';

type Props = {
  range: DashboardDateRangeValue;
};

export function DashboardRecentLeadsTable({ range }: Props) {
  const timeZoneOffsetMinutes = useMemo(() => new Date().getTimezoneOffset(), []);

  const { activeBusinessProfileId } = useAppAuth();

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
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-medium text-foreground">Recent leads</h3>
        <Link
          to="/leads"
          className="group inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          View all
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      <div className="rounded-xl border border-border/60 bg-card/80">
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
      </div>
    </section>
  );
}
