import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import { Select } from '@aery/ui/components/select';

import { RANGE_LABELS, type DashboardRange } from './types';

type DashboardHeaderProps = {
  range: DashboardRange;
  onRangeChange: (value: DashboardRange) => void;
};

export function DashboardHeader({
  range,
  onRangeChange,
}: DashboardHeaderProps) {
  return (
    <section className="border-border/60 bg-card/80 ring-border/40 rounded-3xl border p-6 shadow-sm ring-1 backdrop-blur">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <Badge
            variant="outline"
            className="border-primary/40 bg-primary/10 text-primary w-fit text-xs font-semibold tracking-wide uppercase"
          >
            Analytics overview
          </Badge>
          <div className="space-y-1">
            <h1 className="text-foreground text-3xl font-semibold tracking-tight">
              Dashboard
            </h1>
            <p className="text-muted-foreground text-sm">
              Monitor quiz performance, lead quality, and sync health at a
              glance.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="border-border/70 bg-muted/40 flex items-center gap-3 rounded-full border px-4 py-2 shadow-inner">
            <span className="text-muted-foreground text-[11px] font-semibold tracking-[0.2em] uppercase">
              Range
            </span>
            <Select.Root
              value={range}
              onValueChange={value => onRangeChange(value as DashboardRange)}
            >
              <Select.Trigger className="min-w-[160px] bg-transparent text-sm font-medium" />
              <Select.Content>
                {(Object.keys(RANGE_LABELS) as Array<DashboardRange>).map(
                  key => (
                    <Select.Item key={key} value={key}>
                      {RANGE_LABELS[key]}
                    </Select.Item>
                  )
                )}
              </Select.Content>
            </Select.Root>
          </div>
          <Button variant="outline" size="sm" className="h-9 px-4">
            Export CSV
          </Button>
        </div>
      </div>
    </section>
  );
}
