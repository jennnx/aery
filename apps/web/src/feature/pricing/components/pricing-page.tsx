import { useMemo, useState } from 'react';
import { useAction } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { Button } from '@aery/ui/components/button';
import { Switch } from '@aery/ui/components/switch';
import { Loader } from 'lucide-react';
import { AnimatePresence, motion } from '@aery/ui/lib/motion';

const cn = (...classes: Array<string | false | null | undefined>): string =>
  classes.filter(Boolean).join(' ');

type Interval = 'month' | 'year';

const demoPrices = [
  {
    id: 'launch',
    name: 'Launch',
    description: 'Best for starting out',
    monthlyPrice: 79,
    yearlyPrice: 750,
    isMostPopular: false,
    features: ['AI quiz generator', 'Basic analytics'],
  },
  {
    id: 'pro',
    name: 'Pro',
    description: 'Most popular for growing teams',
    monthlyPrice: 199,
    yearlyPrice: 1910,
    isMostPopular: true,
    features: [
      'Everything in Launch',
      'Advanced branching & scoring',
      'Custom domains',
    ],
  },
  {
    id: 'scale',
    name: 'Scale',
    description: 'Advanced needs & controls',
    monthlyPrice: 499,
    yearlyPrice: 4789,
    isMostPopular: false,
    features: ['Everything in Pro', 'SSO & SCIM', 'Priority support'],
  },
];

function toHumanPrice(value: number, decimals: number): string {
  return value.toFixed(decimals);
}

export default function PricingPage() {
  const [interval, setInterval] = useState<Interval>('month');
  const [isLoading, setIsLoading] = useState(false);
  const [id, setId] = useState<string | null>(null);
  const checkout = useAction(api.billing.actions.createCheckoutSession);
  const plans = useMemo(() => demoPrices, []);

  const onSubscribeClick = async (planId: string) => {
    setIsLoading(true);
    setId(planId);
    try {
      const res = await checkout({
        plan: planId as 'launch' | 'pro' | 'scale',
        interval,
      });
      window.location.assign(res.url);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section id="pricing" className="relative">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
      <div className="mx-auto flex max-w-screen-xl flex-col gap-10 px-4 py-14 md:px-8 md:py-16">
        <div className="mx-auto max-w-4xl text-center">
          <h4 className="text-muted-foreground mb-3 font-medium tracking-tight">Pricing</h4>
          <h1 className="text-foreground bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-4xl font-semibold tracking-tighter text-transparent sm:text-5xl md:text-6xl">
            Simple, transparent plans
          </h1>
          <p className="text-muted-foreground mx-auto mt-6 max-w-2xl text-balance text-base md:text-lg">
            Choose an <strong className="text-foreground font-semibold">affordable plan</strong> designed for clarity and growth.
          </p>
        </div>

        <div className="flex w-full items-center justify-center gap-3">
          <span className="text-muted-foreground text-sm">Monthly</span>
          <Switch
            id="interval"
            onCheckedChange={checked => setInterval(checked ? 'year' : 'month')}
          />
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-sm">Yearly</span>
            {interval === 'year' && (
              <span className="text-primary/80 ring-primary/20 bg-primary/5 inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1">
                Save 20%
              </span>
            )}
          </div>
        </div>

        <motion.div
          className="mx-auto grid w-full justify-center gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          initial="hidden"
          animate="show"
          variants={{ hidden: { opacity: 1 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } }}
        >
          {plans.map(price => (
            <motion.div
              key={price.id}
              variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
              whileHover={{ y: -4 }}
              transition={{ type: 'spring', stiffness: 300, damping: 26, mass: 0.6 }}
              className={cn(
                'text-foreground relative flex w-full max-w-[420px] flex-col gap-5 overflow-hidden rounded-2xl border bg-background p-5 ring-1 ring-transparent transition-shadow',
                price.isMostPopular ? 'ring-primary/20 shadow-sm' : 'shadow-sm'
              )}
            >
              {price.isMostPopular && (
                <div className="text-primary pointer-events-none absolute right-4 top-4 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-primary/20">
                  Most popular
                </div>
              )}

              <div className="flex items-center tracking-tight">
                <div>
                  <h2 className="text-lg font-semibold">{price.name}</h2>
                  <p className="text-muted-foreground text-sm">{price.description}</p>
                </div>
              </div>

              <div className="flex flex-row items-baseline gap-2">
                <span className="text-foreground text-lg font-semibold">$</span>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={`${interval}-${price.id}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: 'easeOut' }}
                    className="text-4xl font-semibold tracking-tight"
                  >
                    {interval === 'year'
                      ? toHumanPrice(Math.round(price.yearlyPrice / 12), 0)
                      : toHumanPrice(price.monthlyPrice, 0)}
                  </motion.span>
                </AnimatePresence>
                <span className="text-muted-foreground text-sm">/ month</span>
                {interval === 'year' && (
                  <span className="text-muted-foreground ml-1 text-xs">Billed annually</span>
                )}
              </div>

              <Button
                className={cn(
                  'group text-primary-foreground relative w-full gap-2 overflow-hidden text-base font-semibold tracking-tight',
                  'hover:ring-primary transform-gpu ring-offset-current transition-all duration-300 ease-out hover:ring-2 hover:ring-offset-2'
                )}
                disabled={isLoading}
                onClick={() => void onSubscribeClick(price.id)}
              >
                <span className="bg-primary absolute right-0 -mt-12 h-32 w-8 translate-x-12 rotate-12 transform-gpu opacity-10 transition-all duration-1000 ease-out group-hover:-translate-x-96" />
                {(!isLoading || (isLoading && id !== price.id)) && <p>Start trial</p>}
                {isLoading && id === price.id && <p>Redirecting…</p>}
                {isLoading && id === price.id && <Loader className="ml-2 h-4 w-4 animate-spin" />}
              </Button>

              {price.features && price.features.length > 0 && (
                <ul className="text-muted-foreground mt-1 flex flex-col gap-2 font-normal">
                  {price.features.map((feature: string, i: number) => (
                    <li key={i} className="text-muted-foreground flex items-center gap-3 text-sm font-medium">
                      <span className="bg-primary text-primary-foreground size-4 shrink-0 rounded-full p-[2px]" />
                      <span className="flex">{feature}</span>
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
