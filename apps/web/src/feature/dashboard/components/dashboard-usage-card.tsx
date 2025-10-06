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
import { useCallback, useMemo } from 'react';
import { useAction, useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { getPromotionalCopy } from '../lib/get-promotional-copy';

function formatQuotaLabel(used: number, limit: number | null) {
  if (limit === null) {
    return `${used.toLocaleString()} used`;
  }
  return `${used.toLocaleString()} of ${limit.toLocaleString()}`;
}

function formatResetLabel(periodEnd: number | null) {
  if (!periodEnd) return 'Usage resets at the end of your billing cycle';
  const formatter = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  });
  return `Resets on ${formatter.format(new Date(periodEnd))}`;
}

export function DashboardUsageCard() {
  const usage = useQuery(api.billing.queries.planUsage);
  const promotionalPricing = useQuery(api.billing.queries.promotionalPricing);
  const createUpgradeCheckoutSession = useAction(
    api.billing.actions.createUpgradeCheckoutSession
  );
  const createProUpgradeCheckoutSession = useAction(
    api.billing.actions.createProUpgradeCheckoutSession
  );

  const promotionalCopy = useMemo(() => {
    if (
      !promotionalPricing?.currentPlanTier ||
      !promotionalPricing.billingInterval
    )
      return null;
    return getPromotionalCopy({
      ...promotionalPricing,
      currentPlanTier: promotionalPricing.currentPlanTier!,
      billingInterval: promotionalPricing.billingInterval!,
    });
  }, [promotionalPricing]);

  const handleUpgrade = useCallback(async () => {
    if (!promotionalPricing?.currentPlanTier) return null;

    let url: string | null = null;
    if (promotionalPricing.currentPlanTier === 'launch') {
      url = (await createProUpgradeCheckoutSession({})).url;
    }
    if (promotionalPricing.currentPlanTier === 'pro') {
      url = (
        await createUpgradeCheckoutSession({
          plan: 'pro',
        })
      ).url;
    }
    if (promotionalPricing.currentPlanTier === 'scale') {
      url = (
        await createUpgradeCheckoutSession({
          plan: 'scale',
        })
      ).url;
    }
    if (!url) {
      return null;
    }

    window.location.assign(url);
  }, [
    promotionalPricing,
    createUpgradeCheckoutSession,
    createProUpgradeCheckoutSession,
  ]);

  const leadStats = useMemo(() => {
    if (!usage) return { used: 0, limit: null, percent: 0 };
    const { used, limit } = usage.lead;
    const denominator = limit ?? Math.max(used, 1);
    return {
      used,
      limit,
      percent: Math.min(100, Math.round((used / denominator) * 100)),
    };
  }, [usage]);

  const aiStats = useMemo(() => {
    if (!usage) return { used: 0, limit: null, percent: 0 };
    const { used, limit } = usage.aiCredits;
    const denominator = limit ?? Math.max(used, 1);
    return {
      used,
      limit,
      percent: Math.min(100, Math.round((used / denominator) * 100)),
    };
  }, [usage]);

  const resetLabel = formatResetLabel(usage?.periodEnd ?? null);
  const isLoading = usage === undefined;

  return (
    <Card className="border-border/50 bg-card/80 ring-border/40 flex h-full flex-col border shadow-sm ring-1">
      <CardHeader className="gap-2 px-8 pt-10 pb-4">
        <CardTitle className="">Plan usage</CardTitle>
        <CardDescription className="text-muted-foreground/80 text-sm">
          {resetLabel}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-center gap-10 px-8">
        <div className="space-y-4">
          <div className="flex items-baseline justify-between text-sm font-medium">
            <span>Leads collected</span>
            <span className="text-muted-foreground text-sm">
              {isLoading
                ? '—'
                : formatQuotaLabel(leadStats.used, leadStats.limit)}
            </span>
          </div>
          {isLoading ? (
            <div className="bg-muted/40 h-3 w-full animate-pulse rounded-full" />
          ) : (
            <Progress
              value={leadStats.percent}
              aria-label="Leads collected usage"
              className="bg-muted/40 h-3"
              indicatorClassName="bg-[linear-gradient(90deg,var(--chart-1),var(--primary))]"
            />
          )}
        </div>

        <div className="space-y-4">
          <div className="flex items-baseline justify-between text-sm font-medium">
            <span>AI credits used</span>
            <span className="text-muted-foreground text-sm">
              {isLoading ? '—' : formatQuotaLabel(aiStats.used, aiStats.limit)}
            </span>
          </div>
          {isLoading ? (
            <div className="bg-muted/40 h-3 w-full animate-pulse rounded-full" />
          ) : (
            <Progress
              value={aiStats.percent}
              aria-label="AI credits usage"
              className="bg-muted/40 h-3"
              indicatorClassName="bg-[linear-gradient(90deg,var(--chart-2),var(--primary))]"
            />
          )}
        </div>
      </CardContent>
      {promotionalCopy && (
        <CardFooter>
          <button
            className="bg-primary/10 text-primary group flex w-full cursor-pointer items-center justify-start gap-3 rounded-2xl px-5 py-4 text-sm font-medium"
            onClick={() => handleUpgrade()}
          >
            <Gift className="h-4 w-4" aria-hidden />
            <span className="underline-offset-4 group-hover:underline">
              {promotionalCopy}
            </span>
          </button>
        </CardFooter>
      )}
    </Card>
  );
}
