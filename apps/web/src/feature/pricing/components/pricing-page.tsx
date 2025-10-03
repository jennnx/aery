import { useState } from 'react';
import { useAction } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { Button } from '@aery/ui/components/button';
import { Switch } from '@aery/ui/components/switch';
import { Loader } from 'lucide-react';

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
    <section id="pricing">
      <div className="mx-auto flex max-w-screen-xl flex-col gap-8 px-4 py-10 md:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <h4 className="text-muted-foreground mb-2 font-medium tracking-tight">
            Pricing
          </h4>
          <h2 className="text-foreground text-3xl font-semibold tracking-tighter sm:text-4xl md:text-5xl lg:text-6xl">
            Simple pricing for everyone.
          </h2>
          <p className="text-muted-foreground mt-6 leading-6 text-balance lg:text-lg">
            Choose an{' '}
            <strong className="text-foreground font-semibold">
              affordable plan
            </strong>{' '}
            that's packed with the best features for engaging your audience,
            creating customer loyalty, and driving sales.
          </p>
        </div>

        <div className="flex w-full items-center justify-center space-x-2">
          <Switch
            id="interval"
            onCheckedChange={checked => setInterval(checked ? 'year' : 'month')}
          />
          <span>Annual (billed yearly)</span>
        </div>

        <div className="mx-auto grid w-full justify-center gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {demoPrices.map(price => (
            <div
              key={price.id}
              className={cn(
                'text-foreground relative flex w-full max-w-[400px] flex-col gap-4 overflow-hidden rounded-2xl border p-4',
                price.isMostPopular
                  ? 'border-primary relative border-2 shadow-[0_0_10px_0_rgba(0,0,0,0.1)]'
                  : ''
              )}
            >
              {price.isMostPopular && (
                <div
                  className="animate-shine pointer-events-none absolute inset-0 size-full rounded-[inherit] will-change-[background-position]"
                  style={{
                    backgroundImage:
                      'radial-gradient(transparent,transparent, rgba(59,130,246,0.35),transparent,transparent)',
                    backgroundSize: '300% 300%',
                    WebkitMask:
                      'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                    mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                    WebkitMaskComposite: 'xor' as unknown as string,
                    maskComposite: 'exclude' as unknown as string,
                    padding: '2px',
                  }}
                />
              )}

              <div className="flex items-center tracking-tight">
                <div>
                  <h2 className="text-lg font-semibold">{price.name}</h2>
                  <p className="text-muted-foreground text-sm">
                    {price.description}
                  </p>
                </div>
              </div>

              <div className="flex flex-row gap-1">
                <span className="text-foreground text-lg font-semibold">
                  $
                  {interval === 'year'
                    ? toHumanPrice(Math.round(price.yearlyPrice / 12), 0)
                    : toHumanPrice(price.monthlyPrice, 0)}
                  <span className="text-sm"> / month</span>
                  {interval === 'year' && (
                    <span className="text-muted-foreground ml-2 text-xs">
                      Billed annually
                    </span>
                  )}
                </span>
              </div>

              <Button
                className={cn(
                  'group text-primary-foreground relative w-full gap-2 overflow-hidden text-lg font-semibold tracking-tighter',
                  'hover:ring-primary transform-gpu ring-offset-current transition-all duration-300 ease-out hover:ring-2 hover:ring-offset-2'
                )}
                disabled={isLoading}
                onClick={() => void onSubscribeClick(price.id)}
              >
                <span className="bg-primary absolute right-0 -mt-12 h-32 w-8 translate-x-12 rotate-12 transform-gpu opacity-10 transition-all duration-1000 ease-out group-hover:-translate-x-96" />
                {(!isLoading || (isLoading && id !== price.id)) && (
                  <p>Start trial</p>
                )}
                {isLoading && id === price.id && <p>Redirecting…</p>}
                {isLoading && id === price.id && (
                  <Loader className="ml-2 h-4 w-4 animate-spin" />
                )}
              </Button>

              <hr className="m-0 h-px w-full border-none bg-gradient-to-r from-neutral-200/0 via-neutral-500/30 to-neutral-200/0" />
              {price.features && price.features.length > 0 && (
                <ul className="text-muted-foreground flex flex-col gap-2 font-normal">
                  {price.features.map((feature: string, i: number) => (
                    <li
                      key={i}
                      className="text-muted-foreground flex items-center gap-3 text-sm font-medium"
                    >
                      <span className="bg-primary text-primary-foreground size-4 shrink-0 rounded-full p-[2px]" />
                      <span className="flex">{feature}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
