import { useState } from 'react';

import { Button } from '@aery/ui/components/button';
import { Checkbox } from '@aery/ui/components/checkbox';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@aery/ui/components/table';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@aery/ui/components/sheet';

import type { DashboardLead } from './types';
import { formatDateTime, formatDuration, getLeadDisplayName } from './utils';

type LeadExplorerTableProps = {
  rows: Array<DashboardLead>;
};

export function LeadExplorerTable({ rows }: LeadExplorerTableProps) {
  const [openId, setOpenId] = useState<DashboardLead['id'] | null>(null);
  const selected = rows.find(row => row.id === openId) ?? null;

  return (
    <div className="border-border/60 bg-background overflow-hidden rounded-2xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Timestamp</TableHead>
            <TableHead>Lead</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Quiz</TableHead>
            <TableHead>Questions answered</TableHead>
            <TableHead>Completed</TableHead>
            <TableHead>Consent</TableHead>
            <TableHead className="w-[80px]">Replay</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(row => {
            const answered = row.metrics?.nQuestionsAnswered ?? null;
            const completed = (row.metrics?.completedAt ?? 0) > 0;
            return (
              <TableRow
                key={row.id}
                className="hover:bg-muted/40 cursor-pointer transition-colors"
                onClick={() => setOpenId(row.id)}
              >
                <TableCell className="text-muted-foreground">
                  {formatDateTime(row.createdAt)}
                </TableCell>
                <TableCell className="text-foreground font-medium">
                  {getLeadDisplayName(row)}
                </TableCell>
                <TableCell>{row.email ?? '—'}</TableCell>
                <TableCell>{row.quizTitle}</TableCell>
                <TableCell>{answered ?? '—'}</TableCell>
                <TableCell>{completed ? 'Yes' : 'No'}</TableCell>
                <TableCell>
                  <Checkbox checked={row.marketingConsent} disabled />
                </TableCell>
                <TableCell>
                  <Button
                    variant="link"
                    size="sm"
                    className="px-0 text-sm"
                    onClick={event => {
                      event.stopPropagation();
                      setOpenId(row.id);
                    }}
                  >
                    Open
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
        <TableCaption>Showing {rows.length} leads in this range</TableCaption>
      </Table>

      <Sheet open={!!selected} onOpenChange={open => !open && setOpenId(null)}>
        <SheetContent side="right" className="bg-card/95 w-full sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>Lead details</SheetTitle>
          </SheetHeader>
          {selected ? (
            <div className="mt-4 space-y-4">
              <DetailRow
                label="Captured"
                value={formatDateTime(selected.createdAt)}
              />
              <DetailRow label="Lead" value={getLeadDisplayName(selected)} />
              <DetailRow label="Email" value={selected.email ?? '—'} />
              <DetailRow label="Quiz" value={selected.quizTitle} />
              <DetailRow
                label="Marketing consent"
                value={selected.marketingConsent ? 'Granted' : 'Not granted'}
              />
              <div className="space-y-2">
                <h4 className="text-foreground text-sm font-semibold">
                  Session metrics
                </h4>
                <DetailRow
                  label="Questions answered"
                  value={
                    selected.metrics
                      ? `${selected.metrics.nQuestionsAnswered}`
                      : '—'
                  }
                />
                <DetailRow
                  label="Completed"
                  value={
                    selected.metrics && selected.metrics.completedAt > 0
                      ? 'Yes'
                      : 'No'
                  }
                />
                <DetailRow
                  label="Duration"
                  value={
                    selected.metrics
                      ? formatDuration(selected.metrics.durationMs)
                      : '—'
                  }
                />
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-foreground font-medium">{value}</span>
    </div>
  );
}
