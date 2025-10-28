import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@aery/ui/components/table';
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  type RowSelectionState,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { createLeadColumns, type LeadTableRow } from './columns';
import { DataTablePagination } from './pagination';

interface LeadsDataTableProps {
  /** Array of leads to display */
  leads: LeadTableRow[];

  /** Loading state */
  isLoading?: boolean;

  /** Pagination */
  enablePagination?: boolean;
  currentPage?: number;
  totalCount?: number;
  canPreviousPage?: boolean;
  canNextPage?: boolean;
  onPageChange?: (page: number) => void;

  /** Sorting */
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSortChange?: (sortBy: string, sortOrder: 'asc' | 'desc') => void;

  /** Row selection callback - notifies parent when selection changes */
  onRowSelectionChange?: (selection: RowSelectionState) => void;

  /** Actions */
  onRowClick?: (leadId: string) => void;
}

/**
 * Reusable leads data table component with dynamic PII columns,
 * sorting, pagination, and row click handling.
 *
 * Features:
 * - Auto-detects PII columns from current page data
 * - Custom lead score sorter (numbers first, then strings)
 * - Optional pagination controls
 * - Clickable rows (navigates to /leads/:id by default)
 * - Loading and empty states
 */
export function LeadsDataTable({
  leads,
  isLoading = false,
  enablePagination = false,
  currentPage = 1,
  totalCount,
  canPreviousPage = false,
  canNextPage = false,
  onPageChange,
  sortBy,
  sortOrder,
  onSortChange,
  onRowSelectionChange,
  onRowClick,
}: LeadsDataTableProps) {
  const navigate = useNavigate();

  // Memoize columns to prevent recreation on every render
  const columns = useMemo(() => createLeadColumns(leads), [leads]);

  // Internal sorting state (controlled if onSortChange provided)
  const [sorting, setSorting] = useState<SortingState>(() => {
    if (sortBy && sortOrder) {
      return [{ id: sortBy, desc: sortOrder === 'desc' }];
    }
    return [];
  });

  // Row selection state (internal only, notifies parent via callback)
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  // Create table instance
  const table = useReactTable({
    data: leads,
    columns,
    state: {
      sorting,
      rowSelection,
    },
    onSortingChange: updater => {
      const newSorting = typeof updater === 'function' ? updater(sorting) : updater;
      setSorting(newSorting);

      // If external sort handler provided, call it
      if (onSortChange && newSorting.length > 0) {
        const sort = newSorting[0];
        if (sort) {
          onSortChange(sort.id, sort.desc ? 'desc' : 'asc');
        }
      }
    },
    onRowSelectionChange: updater => {
      const newSelection = typeof updater === 'function' ? updater(rowSelection) : updater;
      setRowSelection(newSelection);

      // Notify parent if callback provided
      if (onRowSelectionChange) {
        onRowSelectionChange(newSelection);
      }
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualSorting: !!onSortChange, // Server-side sorting if handler provided
    manualPagination: true, // Always manual pagination (Convex cursors)
  });

  const handleRowClick = (leadId: string) => {
    if (onRowClick) {
      onRowClick(leadId);
    } else {
      // Default: navigate to lead detail page
      navigate(`/leads/${leadId}`);
    }
  };

  // Calculate total pages if we have total count
  const totalPages =
    totalCount && enablePagination ? Math.ceil(totalCount / (leads.length || 1)) : undefined;

  return (
    <div className="space-y-4">
      {/* Table */}
      <div className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map(headerGroup => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  <div className="flex items-center justify-center text-muted-foreground">
                    Loading leads...
                  </div>
                </TableCell>
              </TableRow>
            ) : table.getRowModel().rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <p>No leads found</p>
                    <p className="text-sm">Try adjusting your filters</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map(row => (
                <TableRow
                  key={row.id}
                  onClick={() => handleRowClick(row.original.leadId)}
                  className="cursor-pointer hover:bg-muted/50"
                  data-state={row.getIsSelected() && 'selected'}
                >
                  {row.getVisibleCells().map(cell => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {enablePagination && !isLoading && leads.length > 0 && onPageChange && (
        <DataTablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={totalCount}
          pageSize={leads.length}
          currentPageSize={leads.length}
          canPreviousPage={canPreviousPage}
          canNextPage={canNextPage}
          onPageChange={onPageChange}
        />
      )}
    </div>
  );
}
