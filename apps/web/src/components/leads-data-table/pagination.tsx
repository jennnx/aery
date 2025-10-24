import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@aery/ui/components/button';

interface DataTablePaginationProps {
  /** Current page number (1-indexed) */
  currentPage: number;
  /** Total number of pages */
  totalPages?: number;
  /** Total count of items across all pages */
  totalCount?: number;
  /** Number of items per page */
  pageSize?: number;
  /** Number of items currently displayed on this page */
  currentPageSize: number;
  /** Whether there is a previous page available */
  canPreviousPage: boolean;
  /** Whether there is a next page available */
  canNextPage: boolean;
  /** Callback when page changes */
  onPageChange: (page: number) => void;
}

/**
 * Pagination controls for the leads data table.
 * Shows page info, previous/next buttons, and optional total count.
 */
export function DataTablePagination({
  currentPage,
  totalPages,
  totalCount,
  currentPageSize,
  canPreviousPage,
  canNextPage,
  onPageChange,
}: DataTablePaginationProps) {
  return (
    <div className="flex items-center justify-between px-2 py-4">
      {/* Left side: Results count */}
      <div className="text-sm text-muted-foreground">
        {totalCount !== undefined ? (
          <>
            Showing {Math.min(currentPageSize, totalCount)} of {totalCount.toLocaleString()} lead
            {totalCount === 1 ? '' : 's'}
          </>
        ) : (
          <>
            Showing {currentPageSize} lead{currentPageSize === 1 ? '' : 's'}
          </>
        )}
      </div>

      {/* Right side: Page navigation */}
      <div className="flex items-center space-x-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={!canPreviousPage}
        >
          <ChevronLeft className="size-4" />
          Previous
        </Button>

        {/* Page indicator */}
        <div className="flex items-center gap-2 text-sm font-medium">
          {totalPages !== undefined ? (
            <>
              Page {currentPage} of {totalPages}
            </>
          ) : (
            <>Page {currentPage}</>
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={!canNextPage}
        >
          Next
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
