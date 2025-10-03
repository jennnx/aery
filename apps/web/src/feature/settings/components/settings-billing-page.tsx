import SettingsSection from '@/feature/settings/components/settings-section';
import { useAction, useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { useState } from 'react';

export default function SettingsBillingPage() {
  const [loading, setLoading] = useState(false);
  const billing = useQuery(api.billing.queries.billingState);
  const portal = useAction(api.billing.actions.createBillingPortalSession);

  const onManage = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const res = await portal({});
      window.location.assign(res.url);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="grid gap-8">
      <SettingsSection
        title="Billing"
        description={
          billing
            ? `Plan: ${billing.planTier ?? '—'} · Status: ${billing.subscriptionStatus ?? '—'}`
            : 'Loading billing state…'
        }
      >
        <div className="mt-2">
          <button
            onClick={onManage}
            disabled={loading}
            className="focus-visible:ring-ring bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-9 items-center justify-center rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap shadow transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
          >
            {loading ? 'Opening…' : 'Manage subscription'}
          </button>
        </div>
      </SettingsSection>
    </div>
  );
}
