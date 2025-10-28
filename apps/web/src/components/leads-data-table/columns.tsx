import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import { Checkbox } from '@aery/ui/components/checkbox';
import type { ColumnDef } from '@tanstack/react-table';
import { ArrowUpDown } from 'lucide-react';
import { Link } from 'react-router';
import { formatDateTime } from '../../feature/dashboard/lib/utils';
import { detectPIIColumns, PII_FIELD_LABELS, type PIIField } from '../../lib/detect-pii-columns';
import { leadScoreSorter } from '../../lib/lead-score-sorter';

/**
 * Lead data structure as returned from Convex query
 */
export type LeadTableRow = {
  leadId: string;
  quizId: string;
  quizSlug: string;
  quizTitle: string;
  createdAt: number;
  pii: Record<string, string | undefined>;
  leadScore: number | string;
  notes: string | null;
};

/**
 * Creates dynamic column definitions for the leads table.
 * PII columns are detected from the current page of data.
 *
 * @param leads - Current page of lead data
 * @returns Array of column definitions for TanStack Table
 */
export function createLeadColumns(leads: LeadTableRow[]): ColumnDef<LeadTableRow>[] {
  const columns: ColumnDef<LeadTableRow>[] = [];

  // Add select column (always first)
  columns.push(createSelectColumn());

  // Detect which PII fields exist in current page
  const piiFields = detectPIIColumns(leads);

  // Add dynamic PII columns
  for (const field of piiFields) {
    columns.push(createPIIColumn(field));
  }

  // Add static columns (always visible)
  columns.push(createQuizColumn());
  columns.push(createLeadScoreColumn());
  columns.push(createSubmittedColumn());

  return columns;
}

/**
 * Creates the select column with checkboxes for row selection
 */
function createSelectColumn(): ColumnDef<LeadTableRow> {
  return {
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')
        }
        onCheckedChange={value => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={value => row.toggleSelected(!!value)}
        aria-label="Select row"
        onClick={e => e.stopPropagation()} // Prevent row click when clicking checkbox
      />
    ),
    enableSorting: false,
    enableHiding: false,
  };
}

/**
 * Creates a column definition for a PII field
 */
function createPIIColumn(field: PIIField): ColumnDef<LeadTableRow> {
  return {
    id: `pii_${field}`,
    accessorFn: row => row.pii[field],
    header: PII_FIELD_LABELS[field],
    cell: ({ getValue }) => {
      const value = getValue<string | undefined>();
      return value || '—';
    },
  };
}

/**
 * Creates the Quiz column (with link to quiz details)
 */
function createQuizColumn(): ColumnDef<LeadTableRow> {
  return {
    id: 'quiz',
    accessorKey: 'quizTitle',
    header: 'Quiz',
    cell: ({ row }) => {
      const { quizId, quizTitle } = row.original;
      return (
        <Link
          to={`/quizzes/${quizId}`}
          className="text-primary hover:underline"
          onClick={e => e.stopPropagation()}
        >
          {quizTitle}
        </Link>
      );
    },
  };
}

/**
 * Creates the Lead Score column with custom sorter and badge styling
 */
function createLeadScoreColumn(): ColumnDef<LeadTableRow> {
  return {
    accessorKey: 'leadScore',
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          className="h-8 px-2"
        >
          Lead Score
          <ArrowUpDown className="ml-2 size-4" />
        </Button>
      );
    },
    sortingFn: leadScoreSorter,
    cell: ({ getValue }) => {
      const score = getValue<number | string>();

      // Numeric score: show with color-coded badge
      if (typeof score === 'number') {
        const variant = score >= 7 ? 'default' : score >= 4 ? 'secondary' : 'outline';
        return <Badge variant={variant}>{score}</Badge>;
      }

      // String score: show with outline badge
      return <Badge variant="outline">{score}</Badge>;
    },
  };
}

/**
 * Creates the Submitted column (creation time)
 */
function createSubmittedColumn(): ColumnDef<LeadTableRow> {
  return {
    accessorKey: 'createdAt',
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          className="h-8 px-2"
        >
          Submitted
          <ArrowUpDown className="ml-2 size-4" />
        </Button>
      );
    },
    cell: ({ getValue }) => {
      const timestamp = getValue<number>();
      return <span className="text-muted-foreground">{formatDateTime(timestamp)}</span>;
    },
  };
}
