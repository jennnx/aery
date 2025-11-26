import { api } from '@aery/backend/_generated/api';
import { Progress } from '@aery/ui/components/progress';
import { toast } from '@aery/ui/components/sonner';
import { useAction, useQuery } from 'convex/react';
import { Gift } from 'lucide-react';
import { useCallback, useMemo } from 'react';
import { getPromotionalCopy } from '../lib/get-promotional-copy';

function formatQuotaLabel(used: number, limit: number | null) {
  if (limit === null) {
    return `${used.toLocaleString()} used`;
  }
  return `${used.toLocaleString()} of ${limit.toLocaleString()}`;
}

function formatResetLabel(periodEnd: number | null) {
  if (!periodEnd) return 'Resets at end of billing cycle';
  const formatter = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  });
  return `Resets ${formatter.format(new Date(periodEnd))}`;
}

export function DashboardUsageCard() {
  const usage = useQuery(api.billing.usage.queries.getPlanUsage);
  const promotionalPricing = useQuery(api.billing.queries.promotionalPricing);
  const createBillingPortalSession = useAction(api.billing.actions.createBillingPortalSession);

  const promotionalCopy = useMemo(() => {
    if (!(promotionalPricing?.currentPlanTier && promotionalPricing.billingInterval)) return null;
    return getPromotionalCopy({
      ...promotionalPricing,
      currentPlanTier: promotionalPricing.currentPlanTier,
      billingInterval: promotionalPricing.billingInterval,
    });
  }, [promotionalPricing]);

  const handleUpgrade = useCallback(async () => {
    if (!promotionalPricing?.currentPlanTier || !promotionalPricing?.billingInterval) {
      return;
    }

    let intent: 'tier_upgrade' | 'interval_switch' | null = null;

    if (promotionalPricing.currentPlanTier === 'launch') {
      intent = 'tier_upgrade';
    } else if (promotionalPricing.billingInterval === 'month') {
      intent = 'interval_switch';
    }

    if (!intent) {
      return;
    }

    try {
      const { url } = await createBillingPortalSession({ intent });
      window.location.assign(url);
    } catch (error) {
      console.error('Upgrade failed:', error);
      toast.error(
        error instanceof Error
          ? error.message
          : 'Failed to start upgrade. Please try again or contact support.'
      );
    }
  }, [promotionalPricing, createBillingPortalSession]);

  const leadStats = useMemo(() => {
    if (!usage) return { used: 0, limit: null, percent: 0 };
    const { used, limit } = usage.leads;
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
    <div className="flex h-full flex-col">
      <div className="mb-4">
        <h3 className="text-base font-medium text-foreground">Plan usage</h3>
      </div>

      <div className="flex flex-1 flex-col rounded-xl border border-border/60 bg-card/80 p-6 lg:p-8">
        <div className="flex flex-1 flex-col justify-center gap-8">
          <UsageBar
            label="Leads collected"
            value={isLoading ? null : formatQuotaLabel(leadStats.used, leadStats.limit)}
            percent={leadStats.percent}
            isLoading={isLoading}
            variant="primary"
          />
          <UsageBar
            label="AI credits"
            value={isLoading ? null : formatQuotaLabel(aiStats.used, aiStats.limit)}
            percent={aiStats.percent}
            isLoading={isLoading}
            variant="secondary"
          />
        </div>

        <p className="mt-6 text-xs text-muted-foreground">{resetLabel}</p>

        {promotionalCopy && (
          <button
            type="button"
            className="mt-8 flex w-full cursor-pointer items-center gap-3 rounded-lg bg-primary/5 px-4 py-3 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
            onClick={() => handleUpgrade()}
          >
            <Gift className="size-4" aria-hidden={true} />
            <span>{promotionalCopy}</span>
          </button>
        )}
      </div>
    </div>
  );
}

type UsageBarProps = {
  label: string;
  value: string | null;
  percent: number;
  isLoading: boolean;
  variant: 'primary' | 'secondary';
};

function UsageBar({ label, value, percent, isLoading, variant }: UsageBarProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium text-foreground">{label}</span>
        <span className="text-muted-foreground tabular-nums">{value ?? '—'}</span>
      </div>
      {isLoading ? (
        <div className="h-2 w-full animate-pulse rounded-full bg-muted/40" />
      ) : (
        <Progress
          value={percent}
          aria-label={`${label} usage`}
          className="h-2 bg-muted/30"
          indicatorClassName={variant === 'primary' ? 'bg-primary/80' : 'bg-chart-2/80'}
        />
      )}
    </div>
  );
}
