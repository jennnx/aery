import { api } from '@aery/backend/_generated/api';
import { InteractiveGridPattern } from '@aery/ui/components/interactive-grid';
import { motion } from '@aery/ui/lib/motion';
import { cn } from '@aery/ui/lib/utils';
import { useAction } from 'convex/react';
import { Loader } from 'lucide-react';
import { useState } from 'react';
import { ShineBorder } from '@/components/shine-border';

type Interval = 'monthly' | 'yearly';

interface PricingTabsProps {
  activeTab: Interval;
  setActiveTab: (tab: Interval) => void;
  className?: string;
}

function PricingTabs({ activeTab, setActiveTab, className }: PricingTabsProps) {
  return (
    <div
      className={cn(
        'bg-muted relative flex h-9 w-fit cursor-pointer flex-row items-center rounded-full border p-0.5 backdrop-blur-sm',
        className
      )}
    >
      {['monthly', 'yearly'].map(tab => (
        <button
          key={tab}
          type="button"
          onClick={() => setActiveTab(tab as Interval)}
          className={cn('relative z-[1] flex h-8 cursor-pointer items-center justify-center px-2', {
            'z-0': activeTab === tab,
          })}
        >
          {activeTab === tab && (
            <motion.div
              layoutId="active-tab"
              className="border-border absolute inset-0 rounded-full border bg-white shadow-md dark:bg-[#3F3F46]"
              transition={{
                duration: 0.2,
                type: 'spring',
                stiffness: 300,
                damping: 25,
                velocity: 2,
              }}
            />
          )}
          <span
            className={cn(
              'relative block shrink-0 text-sm font-medium duration-200',
              activeTab === tab ? 'text-primary' : 'text-muted-foreground'
            )}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
            {tab === 'yearly' && (
              <span className="text-primary bg-primary/10 ml-2 w-[calc(100%+1rem)] rounded-full px-1 py-0.5 text-xs font-semibold">
                -20%
              </span>
            )}
          </span>
        </button>
      ))}
    </div>
  );
}

const pricingTiers = [
  {
    id: 'launch',
    name: 'Launch',
    price: '$79',
    yearlyPrice: '$750',
    features: [
      '100 leads per month',
      '300 AI credits per month',
      'Unlimited business profiles',
      '1 active quiz',
      'Automatic CRM sync',
      'Advanced analytics & reporting',
      'Standard support',
    ],
    description: 'Perfect for getting started with AI-powered quizzes.',
    buttonText: 'Start free trial',
    isPopular: false,
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '$199',
    yearlyPrice: '$1,910',
    features: [
      '500 leads per month',
      '1,000 AI credits per month',
      'Unlimited business profiles',
      '10 active quizzes',
      'Automatic CRM sync',
      'Advanced analytics & reporting',
      'Priority support',
    ],
    description: 'Higher limits and professional features for growing teams.',
    buttonText: 'Start free trial',
    isPopular: true,
  },
  {
    id: 'scale',
    name: 'Scale',
    price: '$499',
    yearlyPrice: '$4,789',
    features: [
      '3,000 leads per month',
      '5,000 AI credits per month',
      'Unlimited business profiles',
      'Unlimited active quizzes',
      'Automatic CRM sync',
      'Advanced analytics & reporting',
      'Dedicated support',
    ],
    description: 'Enterprise-grade features and support for scaling businesses.',
    buttonText: 'Start free trial',
    isPopular: false,
  },
];

interface PriceDisplayProps {
  tier: (typeof pricingTiers)[0];
  billingCycle: Interval;
}

function PriceDisplay({ tier, billingCycle }: PriceDisplayProps) {
  const getDisplayPrice = () => {
    if (billingCycle === 'monthly') {
      return tier.price;
    }
    const yearlyAmount = Number.parseFloat(tier.yearlyPrice.replace(/[$,]/g, ''));
    const monthlyEquivalent = Math.round(yearlyAmount / 12);
    return `$${monthlyEquivalent}`;
  };

  const price = getDisplayPrice();

  return (
    <motion.span
      key={price}
      className="text-4xl font-semibold"
      initial={{
        opacity: 0,
        x: billingCycle === 'yearly' ? -10 : 10,
        filter: 'blur(5px)',
      }}
      animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
    >
      {price}
    </motion.span>
  );
}

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<Interval>('monthly');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingPlanId, setLoadingPlanId] = useState<string | null>(null);
  const checkout = useAction(api.billing.actions.createCheckoutSession);

  const onSubscribeClick = async (planId: string) => {
    setIsLoading(true);
    setLoadingPlanId(planId);
    try {
      const res = await checkout({
        plan: planId as 'launch' | 'pro' | 'scale',
        interval: billingCycle === 'monthly' ? 'month' : 'year',
      });
      window.location.assign(res.url);
    } finally {
      setIsLoading(false);
      setLoadingPlanId(null);
    }
  };

  return (
    <section
      id="pricing"
      className="relative flex min-h-screen w-full flex-col items-center justify-center gap-10 overflow-hidden pb-10"
    >
      {/* Subtle background grid */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_80%)]">
        <InteractiveGridPattern
          width={40}
          height={40}
          squares={[100, 50]}
          className="opacity-60 dark:opacity-50"
          squaresClassName="fill-gray-300/30 stroke-gray-300/30 dark:fill-gray-600/30 dark:stroke-gray-600/30"
        />
      </div>

      <div className="h-full w-full border-b p-10 md:p-14">
        <div className="mx-auto flex max-w-xl flex-col items-center justify-center gap-2">
          <h2 className="text-center text-3xl font-medium tracking-tighter text-balance md:text-5xl">
            Get started for free
          </h2>
          <p className="text-muted-foreground text-center font-medium text-balance">
            Every plan comes with a 14-day free trial.
          </p>
        </div>
      </div>

      <div className="relative h-full w-full">
        <div className="absolute -top-18 left-1/2 -translate-x-1/2">
          <PricingTabs
            activeTab={billingCycle}
            setActiveTab={setBillingCycle}
            className="mx-auto"
          />
        </div>

        <div className="mx-auto grid w-full max-w-6xl gap-4 px-6 min-[650px]:grid-cols-2 min-[900px]:grid-cols-3">
          {pricingTiers.map(tier => (
            <div
              key={tier.name}
              className={cn(
                'relative grid h-fit grid-rows-[180px_auto_1fr] rounded-xl min-[650px]:h-full min-[900px]:h-fit',
                tier.isPopular
                  ? 'bg-accent scale-105 md:shadow-[0px_61px_24px_-10px_rgba(0,0,0,0.01),0px_34px_20px_-8px_rgba(0,0,0,0.05),0px_15px_15px_-6px_rgba(0,0,0,0.09),0px_4px_8px_-2px_rgba(0,0,0,0.10),0px_0px_0px_1px_rgba(0,0,0,0.08)]'
                  : 'border-border border bg-[#F3F4F6] dark:bg-[#F9FAFB]/[0.02]'
              )}
            >
              {tier.isPopular && (
                <ShineBorder
                  borderWidth={2}
                  duration={14}
                  shineColor={['#F0FDF7', '#CBFBE5', '#6EE7B7', '#58BC94']}
                />
              )}
              <div className="flex flex-col gap-4 p-4">
                <p className="text-sm">
                  {tier.name}
                  {tier.isPopular && (
                    <span className="bg-secondary ml-2 inline-flex h-6 w-fit items-center justify-center rounded-full px-2 text-sm text-white shadow-[0px_6px_6px_-3px_rgba(0,0,0,0.08),0px_3px_3px_-1.5px_rgba(0,0,0,0.08),0px_1px_1px_-0.5px_rgba(0,0,0,0.08),0px_0px_0px_1px_rgba(255,255,255,0.12)_inset,0px_1px_0px_0px_rgba(255,255,255,0.12)_inset]">
                      Popular
                    </span>
                  )}
                </p>
                <div className="mt-2 flex items-baseline">
                  <PriceDisplay tier={tier} billingCycle={billingCycle} />
                  <span className="ml-2">/month</span>
                </div>
                <p className="mt-4 text-sm">{tier.description}</p>
              </div>

              <div className="flex flex-col gap-2 p-4 pt-0">
                <button
                  type="button"
                  disabled={isLoading && loadingPlanId === tier.id}
                  onClick={() => void onSubscribeClick(tier.id)}
                  className="bg-primary flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-normal tracking-wide text-white shadow-[inset_0_1px_2px_rgba(255,255,255,0.25),0_3px_3px_-1.5px_rgba(16,24,40,0.06),0_1px_1px_rgba(16,24,40,0.08)] transition-all ease-out active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isLoading && loadingPlanId === tier.id ? (
                    <>
                      Redirecting...
                      <Loader className="h-4 w-4 animate-spin" />
                    </>
                  ) : (
                    tier.buttonText
                  )}
                </button>
              </div>
              <hr className="border-border dark:border-white/20" />
              <div className="p-4">
                {tier.name !== 'Launch' && (
                  <p className="mb-4 text-sm">
                    Everything in {tier.name === 'Pro' ? 'Launch' : 'Pro'} +
                  </p>
                )}
                <ul className="space-y-3">
                  {tier.features.map(feature => (
                    <li key={feature} className="flex items-center gap-2">
                      <div
                        className={cn(
                          'border-primary/20 flex size-5 items-center justify-center rounded-full border',
                          tier.isPopular && 'bg-muted-foreground/40 border-border'
                        )}
                      >
                        <div className="flex size-3 items-center justify-center">
                          <svg
                            width="8"
                            height="7"
                            viewBox="0 0 8 7"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            className="block dark:hidden"
                          >
                            <title>Checkmark</title>
                            <path
                              d="M1.5 3.48828L3.375 5.36328L6.5 0.988281"
                              stroke="#101828"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>

                          <svg
                            width="8"
                            height="7"
                            viewBox="0 0 8 7"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            className="hidden dark:block"
                          >
                            <title>Checkmark</title>
                            <path
                              d="M1.5 3.48828L3.375 5.36328L6.5 0.988281"
                              stroke="#FAFAFA"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </div>
                      </div>
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 flex flex-col items-center gap-2">
        <img src="/cat.svg" alt="Cat" className="size-10" />
        <p className="text-muted-foreground text-center text-base font-semibold">Rest assured!</p>
        <p className="text-muted-foreground text-center text-sm">
          We'll send you a reminder 7 days before your trial ends.
        </p>
      </div>
    </section>
  );
}
