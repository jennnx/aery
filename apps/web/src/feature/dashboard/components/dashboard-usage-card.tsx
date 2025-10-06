import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import { Progress } from '@aery/ui/components/progress';
import { Gift } from 'lucide-react';

const MOCK_USAGE = {
  leadsCollected: {
    used: 286,
    total: 500,
  },
  aiCredits: {
    used: 18_500,
    total: 25_000,
  },
  renewalDateLabel: 'Resets on Sept 9',
  promotion: 'Upgrade to Pro for 10% off',
};

export function DashboardUsageCard() {
  const leadsPercent = Math.min(
    100,
    Math.round(
      (MOCK_USAGE.leadsCollected.used / MOCK_USAGE.leadsCollected.total) * 100
    )
  );
  const aiPercent = Math.min(
    100,
    Math.round((MOCK_USAGE.aiCredits.used / MOCK_USAGE.aiCredits.total) * 100)
  );

  return (
    <Card className="border-border/50 bg-card/80 ring-border/40 flex h-full flex-col border shadow-sm ring-1">
      <CardHeader className="gap-2 px-8 pt-10 pb-0">
        <CardTitle className="">Plan usage</CardTitle>
        <CardDescription className="">
          {MOCK_USAGE.renewalDateLabel}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-center gap-10 px-8">
        <div className="space-y-4">
          <div className="flex items-baseline justify-between text-sm font-medium">
            <span>Leads collected</span>
            <span className="text-muted-foreground text-sm">
              {MOCK_USAGE.leadsCollected.used.toLocaleString()} of{' '}
              {MOCK_USAGE.leadsCollected.total.toLocaleString()}
            </span>
          </div>
          <Progress
            value={leadsPercent}
            aria-label="Leads collected usage"
            className="bg-muted/40 h-3"
            indicatorClassName="bg-[linear-gradient(90deg,var(--chart-1),var(--primary))]"
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-baseline justify-between text-sm font-medium">
            <span>AI credits used</span>
            <span className="text-muted-foreground text-sm">
              {MOCK_USAGE.aiCredits.used.toLocaleString()} of{' '}
              {MOCK_USAGE.aiCredits.total.toLocaleString()}
            </span>
          </div>
          <Progress
            value={aiPercent}
            aria-label="AI credits usage"
            className="bg-muted/40 h-3"
            indicatorClassName="bg-[linear-gradient(90deg,var(--chart-2),var(--primary))]"
          />
        </div>
      </CardContent>
      <CardFooter>
        <div className="bg-primary/10 text-primary flex w-full items-center gap-3 rounded-2xl px-5 py-4 text-sm font-medium">
          <Gift className="h-4 w-4" aria-hidden />
          <span>{MOCK_USAGE.promotion}</span>
        </div>
      </CardFooter>
    </Card>
  );
}
