import { useMemo, useState } from 'react';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import { Badge } from '@aery/ui/components/badge';
import { cn } from '@aery/ui/lib/utils';

import type { DashboardLead } from './types';
import { makeHistogram } from './utils';
import { QualityBarChart } from './quality-bar-chart';

type LeadQualityProps = {
  leads: Array<DashboardLead>;
};

export function LeadQuality({ leads }: LeadQualityProps) {
  const [filter, setFilter] = useState<'all' | 'consented'>('all');

  const counts = useMemo(() => {
    return leads
      .filter(lead => (filter === 'consented' ? lead.marketingConsent : true))
      .map(lead => lead.metrics?.nQuestionsAnswered ?? 0);
  }, [leads, filter]);

  const maxAnswered = counts.length > 0 ? Math.max(...counts) : 0;
  const bucketCount = Math.min(
    10,
    Math.max(1, maxAnswered || (leads.length > 0 ? 5 : 1))
  );
  const histogram = useMemo(
    () => makeHistogram(counts, bucketCount, Math.max(maxAnswered, 1)),
    [counts, bucketCount, maxAnswered]
  );
  const threshold = Math.max(1, Math.round(Math.max(maxAnswered, 1) * 0.7));

  return (
    <Card className="border-border/60 bg-card/90 border shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-foreground flex items-center justify-between text-lg font-semibold">
          <span>Lead depth</span>
          <div className="flex items-center gap-2">
            <Badge
              className={cn(
                'border-border/60 bg-background/70 cursor-pointer border shadow-sm transition',
                filter === 'all' && 'ring-primary/30 ring-2'
              )}
              variant="secondary"
              onClick={() => setFilter('all')}
            >
              All leads
            </Badge>
            <Badge
              className={cn(
                'border-border/60 bg-background/70 cursor-pointer border shadow-sm transition',
                filter === 'consented' && 'ring-primary/30 ring-2'
              )}
              variant="secondary"
              onClick={() => setFilter('consented')}
            >
              Marketing consent
            </Badge>
          </div>
        </CardTitle>
        <CardDescription>
          Distribution of answered questions across captured leads.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        {histogram.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No lead interactions captured yet.
          </p>
        ) : (
          <QualityBarChart
            data={histogram}
            domainMax={Math.max(maxAnswered, 1)}
            threshold={threshold}
          />
        )}
      </CardContent>
    </Card>
  );
}
