import SettingsSection from '@/feature/settings/components/settings-section';
import { useAction, useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { useState } from 'react';
import { Button } from '@aery/ui/components/button';
import { CreditCard, Check } from 'lucide-react';

const PLAN_DETAILS = {
  launch: {
    name: 'Launch',
    price: '$79/month',
    features: [
      '100 leads per month',
      '300 AI credits per month',
      '1 business profile',
      '1 quiz',
      'Automatic CRM sync',
      'Advanced analytics & reporting',
      'Standard support',
    ],
  },
  pro: {
    name: 'Pro',
    price: '$199/month',
    features: [
      '500 leads per month',
      '1,000 AI credits per month',
      '5 business profiles',
      '10 quizzes',
      'Automatic CRM sync',
      'Advanced analytics & reporting',
      'Priority support',
    ],
  },
  scale: {
    name: 'Scale',
    price: '$499/month',
    features: [
      '3,000 leads per month',
      '5,000 AI credits per month',
      'Unlimited business profiles',
      'Unlimited quizzes',
      'Automatic CRM sync',
      'Advanced analytics & reporting',
      'Dedicated support',
    ],
  },
};

function getStatusDisplay(status: string | null): {
  label: string;
  description: string;
  variant: 'default' | 'success' | 'warning' | 'destructive';
} {
  switch (status) {
    case 'active':
      return {
        label: 'Active',
        description: 'Your subscription is active and in good standing.',
        variant: 'success',
      };
    case 'trialing':
      return {
        label: 'Trial',
        description: 'Your free trial is active. No payment required yet.',
        variant: 'default',
      };
    case 'past_due':
      return {
        label: 'Past Due',
        description: 'Please update your payment method to continue service.',
        variant: 'warning',
      };
    case 'canceled':
      return {
        label: 'Canceled',
        description: 'Your subscription has been canceled.',
        variant: 'destructive',
      };
    case 'unpaid':
      return {
        label: 'Unpaid',
        description: 'Please update your payment information.',
        variant: 'destructive',
      };
    case 'incomplete':
    case 'incomplete_expired':
      return {
        label: 'Incomplete',
        description: 'Please complete your subscription setup.',
        variant: 'warning',
      };
    default:
      return {
        label: 'Free',
        description: 'You are currently on the free plan.',
        variant: 'default',
      };
  }
}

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

  const currentPlan = billing?.planTier
    ? PLAN_DETAILS[billing.planTier as keyof typeof PLAN_DETAILS]
    : null;
  const statusDisplay = getStatusDisplay(billing?.subscriptionStatus ?? null);

  return (
    <div className="space-y-8">
      <SettingsSection
        title="Current Plan"
        description="View and manage your subscription plan and billing information."
      >
        {billing === undefined ? (
          <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-6">
            <div className="h-6 w-32 rounded bg-slate-200" />
            <div className="mt-4 h-4 w-48 rounded bg-slate-200" />
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <h3 className="text-xl font-semibold text-slate-900">
                  {currentPlan?.name ?? 'Free Plan'}
                </h3>
                {currentPlan && (
                  <p className="text-slate-700">{currentPlan.price}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium ${
                    statusDisplay.variant === 'success'
                      ? 'bg-green-50 text-green-700 ring-1 ring-green-600/20'
                      : statusDisplay.variant === 'warning'
                        ? 'bg-yellow-50 text-yellow-800 ring-1 ring-yellow-600/20'
                        : statusDisplay.variant === 'destructive'
                          ? 'bg-red-50 text-red-700 ring-1 ring-red-600/20'
                          : 'bg-slate-50 text-slate-700 ring-1 ring-slate-600/20'
                  }`}
                >
                  {statusDisplay.label}
                </span>
              </div>
            </div>

            <p className="mt-3 text-[15px] leading-6 text-slate-600">
              {statusDisplay.description}
            </p>

            {currentPlan && (
              <div className="mt-6 space-y-3 border-t border-slate-200 pt-6">
                <p className="text-sm font-medium text-slate-900">
                  What's included:
                </p>
                <ul className="space-y-2">
                  {currentPlan.features.map((feature, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-3 text-[15px] leading-6 text-slate-700"
                    >
                      <Check className="mt-0.5 size-5 shrink-0 text-slate-400" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 flex gap-3 border-t border-slate-200 pt-6">
              <Button
                onClick={onManage}
                disabled={loading}
                variant="default"
                className="transition-all duration-150"
              >
                <CreditCard className="mr-2 size-4" />
                {loading ? 'Opening…' : 'Manage Subscription'}
              </Button>
            </div>
          </div>
        )}
      </SettingsSection>
    </div>
  );
}
