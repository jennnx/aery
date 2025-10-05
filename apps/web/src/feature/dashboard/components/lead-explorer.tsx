import { useMemo, useState } from 'react';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import { Input } from '@aery/ui/components/input';
import { Select } from '@aery/ui/components/select';

import type { DashboardLead } from './types';
import { getLeadDisplayName } from './utils';
import { LeadExplorerTable } from './lead-explorer-table';

type LeadExplorerProps = {
  rows: Array<DashboardLead>;
  isLoading: boolean;
};

export function LeadExplorer({ rows, isLoading }: LeadExplorerProps) {
  const [query, setQuery] = useState('');
  const [consent, setConsent] = useState<'all' | 'Y' | 'N'>('all');
  const [quizFilter, setQuizFilter] = useState('all');

  const quizOptions = useMemo(() => {
    const unique = new Set(rows.map(row => row.quizTitle));
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [rows]);

  const filtered = useMemo(() => {
    return rows.filter(row => {
      const matchesQuery = query
        ? `${getLeadDisplayName(row)} ${row.email ?? ''}`
            .toLowerCase()
            .includes(query.toLowerCase())
        : true;
      if (!matchesQuery) return false;
      if (consent !== 'all') {
        const wantsConsent = consent === 'Y';
        if (row.marketingConsent !== wantsConsent) return false;
      }
      if (quizFilter !== 'all' && row.quizTitle !== quizFilter) return false;
      return true;
    });
  }, [rows, query, consent, quizFilter]);

  return (
    <Card className="border-border/60 bg-card/90 border shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-foreground text-lg font-semibold">
          Lead explorer
        </CardTitle>
        <CardDescription>
          Inspect the latest leads, filter by consent status, and open
          conversational details.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="border-border/60 bg-muted/20 mb-6 rounded-2xl border p-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div className="flex flex-col gap-2">
              <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                Search
              </span>
              <Input
                placeholder="Search by name or email"
                value={query}
                onChange={event => setQuery(event.target.value)}
                className="h-10"
              />
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                Consent
              </span>
              <Select.Root
                value={consent}
                onValueChange={value => setConsent(value as typeof consent)}
              >
                <Select.Trigger className="bg-background/70" />
                <Select.Content>
                  <Select.Item value="all">All leads</Select.Item>
                  <Select.Item value="Y">Marketing consent</Select.Item>
                  <Select.Item value="N">No consent</Select.Item>
                </Select.Content>
              </Select.Root>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                Quiz
              </span>
              <Select.Root
                value={quizFilter}
                onValueChange={value => setQuizFilter(value)}
              >
                <Select.Trigger className="bg-background/70" />
                <Select.Content>
                  <Select.Item value="all">All quizzes</Select.Item>
                  {quizOptions.map(option => (
                    <Select.Item key={option} value={option}>
                      {option}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select.Root>
            </div>
          </div>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground text-sm">
            Loading captured leads…
          </p>
        ) : filtered.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No leads match the selected filters.
          </p>
        ) : (
          <LeadExplorerTable rows={filtered} />
        )}
      </CardContent>
    </Card>
  );
}
