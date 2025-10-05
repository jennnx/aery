import { Button } from '@aery/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import { Badge } from '@aery/ui/components/badge';
import { cn } from '@aery/ui/lib/utils';

type DestinationRowProps = {
  name: string;
  status: 'ok' | 'warning' | 'error';
  lastSync: string;
  events: number;
  failures: number;
};

export function CRMSync() {
  return (
    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
      <Card className="border-border/60 bg-card/90 border shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-foreground text-lg font-semibold">
            CRM sync
          </CardTitle>
          <CardDescription>
            Ensure downstream systems stay aligned with your latest leads.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="space-y-3">
            <DestinationRow
              name="HubSpot"
              status="ok"
              lastSync="2h ago"
              events={54}
              failures={1}
            />
            <DestinationRow
              name="Salesforce"
              status="warning"
              lastSync="5h ago"
              events={31}
              failures={0}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <Button variant="outline" size="sm" className="border-border/70">
              Open mapping
            </Button>
            <Button variant="ghost" size="sm" className="text-primary">
              View logs
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function DestinationRow({
  name,
  status,
  lastSync,
  events,
  failures,
}: DestinationRowProps) {
  const badgeClasses =
    status === 'ok'
      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/40'
      : status === 'warning'
        ? 'bg-amber-500/15 text-amber-400 border border-amber-500/40'
        : 'bg-destructive/15 text-destructive border border-destructive/40';

  return (
    <div className="border-border/60 flex items-center justify-between rounded-xl border px-4 py-3">
      <div>
        <div className="flex items-center gap-2">
          <span className="text-foreground font-medium">{name}</span>
          <Badge
            className={cn('rounded-full px-2 py-0.5 text-xs', badgeClasses)}
          >
            {status === 'ok'
              ? 'Healthy'
              : status === 'warning'
                ? 'Attention'
                : 'Error'}
          </Badge>
        </div>
        <div className="text-muted-foreground mt-1 text-xs">
          {events} synced · {failures} failures · Last sync {lastSync}
        </div>
      </div>
      <Button variant="ghost" size="sm" className="text-primary text-sm">
        Manage
      </Button>
    </div>
  );
}
