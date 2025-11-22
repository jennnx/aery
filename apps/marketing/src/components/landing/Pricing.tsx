import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { Button } from '../ui/button';

const plans = [
  {
    name: 'Launch',
    price: '79',
    description: 'Perfect for early-stage startups starting their PLG motion.',
    features: [
      '100 leads per month',
      '300 AI credits per month',
      '1 active quiz',
      'Unlimited business profiles',
      'Advanced analytics',
      'Realtime sync to CRM',
    ],
  },
  {
    name: 'Pro',
    price: '199',
    popular: true,
    description: 'For growing teams who need more volume and flexibility.',
    features: [
      '500 leads per month',
      '1,000 AI credits per month',
      '10 active quizzes',
      'Unlimited business profiles',
      'Advanced analytics',
      'Realtime sync to CRM',
    ],
  },
  {
    name: 'Scale',
    price: '499',
    description: 'High volume lead generation for established SaaS.',
    features: [
      '3,000 leads per month',
      '5,000 AI credits per month',
      'Unlimited active quizzes',
      'Unlimited business profiles',
      'Advanced analytics',
      'Realtime sync to CRM',
    ],
  },
];

export function Pricing() {
  return (
    <section id="pricing" className="py-24 bg-slate-50/50 border-y border-slate-100">
      <div className="container mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
            Transparent Pricing. No added fees.
          </h2>
          <p className="text-lg text-slate-600">Start for free today. Upgrade as you grow.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              whileHover={{ y: -8 }}
              transition={{ delay: i * 0.1, duration: 0.3 }}
              className={`relative rounded-2xl border p-8 bg-white shadow-sm flex flex-col ${
                plan.popular
                  ? 'border-primary/50 ring-1 ring-primary/20 shadow-xl shadow-primary/5 z-10'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-primary text-white px-4 py-1 rounded-full text-sm font-medium shadow-sm whitespace-nowrap">
                  Most Recommended
                </div>
              )}

              <div className="mb-8">
                <h3 className="text-lg font-semibold text-slate-900 mb-2">{plan.name}</h3>
                <div className="flex items-baseline gap-1 mb-4">
                  <span className="text-4xl font-bold text-slate-900">${plan.price}</span>
                  <span className="text-slate-500">/month</span>
                </div>
                <p className="text-sm text-slate-500 leading-relaxed">{plan.description}</p>
              </div>

              <ul className="space-y-4 mb-8 flex-1">
                {plan.features.map(feature => (
                  <li key={feature} className="flex items-start gap-3 text-sm text-slate-700">
                    <div className="mt-1 w-4 h-4 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                      <Check className="w-2.5 h-2.5 text-emerald-600" />
                    </div>
                    {feature}
                  </li>
                ))}
              </ul>

              <Button
                className={`w-full ${plan.popular ? 'bg-primary hover:bg-primary/90 text-white' : 'bg-slate-900 hover:bg-slate-800 text-white'}`}
                variant={plan.popular ? 'default' : 'default'}
                asChild
              >
                <a href="https://gifted-cherry-14.authkit.app/sign-up">Get started for free</a>
              </Button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
