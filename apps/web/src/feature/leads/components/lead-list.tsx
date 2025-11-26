import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import type { RowSelectionState } from '@tanstack/react-table';
import { useQuery } from 'convex/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { LeadsDataTable, type LeadTableRow } from '@/components/leads-data-table';
import { useAppAuth } from '@/hooks/use-app-auth';
import { LeadsFilters } from './leads-filters';

export default function LeadList() {
  const { activeBusinessProfileId } = useAppAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // Parse URL state
  const quizFilter = searchParams.get('quiz') || undefined;
  const searchText = searchParams.get('search') || '';
  const dateFrom = searchParams.get('from') ? Number(searchParams.get('from')) : undefined;
  const dateTo = searchParams.get('to') ? Number(searchParams.get('to')) : undefined;
  const sortBy = searchParams.get('sort') || '_creationTime';
  const sortOrder = (searchParams.get('order') as 'asc' | 'desc') || 'desc';
  const page = searchParams.get('page') ? Number(searchParams.get('page')) : 1;

  // Track cursor history for pagination
  const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);

  // Track row selection
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const updateURLParams = useCallback(
    (updates: Record<string, string | undefined>) => {
      setSearchParams(prev => {
        const newParams = new URLSearchParams(prev);

        for (const [key, value] of Object.entries(updates)) {
          if (value === undefined || value === '') {
            newParams.delete(key);
          } else {
            newParams.set(key, value);
          }
        }

        return newParams;
      });
    },
    [setSearchParams]
  );

  // Fetch leads data
  const leadsData = useQuery(
    api.leads.queries.getLeadsForTable,
    activeBusinessProfileId
      ? {
          businessProfileId: activeBusinessProfileId,
          quizId: quizFilter as Id<'quizzes'> | undefined,
          dateFrom,
          dateTo,
          searchText: searchText || undefined,
          sortBy,
          sortOrder,
          paginationOpts: {
            numItems: 25,
            cursor: cursors[page - 1],
          },
        }
      : 'skip'
  );

  // Fetch total count
  const totalCount = useQuery(
    api.leads.queries.countLeadsForTable,
    activeBusinessProfileId
      ? {
          businessProfileId: activeBusinessProfileId,
          quizId: quizFilter as Id<'quizzes'> | undefined,
          dateFrom,
          dateTo,
          searchText: searchText || undefined,
        }
      : 'skip'
  );

  // Update cursor history when we get a new continuation cursor
  useEffect(() => {
    if (leadsData?.continueCursor && page === cursors.length) {
      setCursors(prev => [...prev, leadsData.continueCursor ?? undefined]);
    }
  }, [leadsData?.continueCursor, page, cursors.length]);

  // Reset to page 1 and clear cursor history when filters change
  // biome-ignore lint/correctness/useExhaustiveDependencies: Filter values are derived from searchParams, but we explicitly list them to make the intent clear: run this effect when FILTERS change, not when page changes. The linter sees them as redundant, but removing them would break the logic.
  useEffect(() => {
    setCursors([undefined]);
    updateURLParams({ page: '1' });
  }, [quizFilter, searchText, dateFrom, dateTo, sortBy, sortOrder, updateURLParams]);

  const handleQuizChange = (quizId: string | undefined) => {
    updateURLParams({ quiz: quizId, page: '1' });
  };

  const handleSearchChange = (search: string) => {
    updateURLParams({ search, page: '1' });
  };

  const handleDateRangeChange = (from: number | undefined, to: number | undefined) => {
    updateURLParams({
      from: from?.toString(),
      to: to?.toString(),
      page: '1',
    });
  };

  const handleSortChange = (newSortBy: string, newSortOrder: 'asc' | 'desc') => {
    updateURLParams({
      sort: newSortBy,
      order: newSortOrder,
      page: '1',
    });
  };

  const handlePageChange = (newPage: number) => {
    updateURLParams({ page: newPage.toString() });
  };

  const leads = leadsData?.leads ?? [];
  const canNextPage = leadsData?.isDone === false;
  const canPreviousPage = page > 1;

  // Derive selected leads from row selection state
  const selectedLeads = useMemo(() => {
    const selected: LeadTableRow[] = [];
    for (const key of Object.keys(rowSelection)) {
      const lead = leads[Number(key)];
      if (lead) {
        selected.push(lead);
      }
    }
    return selected;
  }, [rowSelection, leads]);

  return (
    <div className="min-h-full bg-gradient-to-b from-muted/30 via-background to-background">
      <UniversalMainPadding>
        <div className="space-y-6 pb-8 pt-3 lg:pt-4">
          {/* Header */}
          <div>
            <h1 className="text-2xl font-semibold">Leads</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              View and manage all leads from your quizzes
            </p>
          </div>

          {/* Filters */}
          <LeadsFilters
            quizFilter={quizFilter}
            searchText={searchText}
            dateFrom={dateFrom}
            dateTo={dateTo}
            selectedLeads={selectedLeads}
            onQuizChange={handleQuizChange}
            onSearchChange={handleSearchChange}
            onDateRangeChange={handleDateRangeChange}
          />

          {/* Data Table */}
          <LeadsDataTable
            leads={leads}
            isLoading={!leadsData && activeBusinessProfileId !== undefined}
            enablePagination={true}
            currentPage={page}
            totalCount={totalCount}
            canPreviousPage={canPreviousPage}
            canNextPage={canNextPage}
            onPageChange={handlePageChange}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSortChange={handleSortChange}
            onRowSelectionChange={setRowSelection}
          />
        </div>
      </UniversalMainPadding>
    </div>
  );
}
