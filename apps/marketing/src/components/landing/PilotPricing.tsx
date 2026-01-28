import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { Button } from '../ui/button';

const FIT_CHECK_QUIZ_URL = 'https://quiz.tryaery.com/q/aery-pilot-program-qualification-quiz';

const pilotIncludes = [
  'Custom quiz strategy & copywriting',
  'Full quiz build with personalized results',
  'Installation on your site',
  '30-day monitoring & optimization',
  'Performance report with recommendations',
  'CRM integration (HubSpot/Salesforce)',
];

const afterPilotIncludes = [
  'Continued quiz hosting & delivery',
  'Ongoing optimization & A/B testing',
  'Priority support',
  'Additional quizzes at request',
];

export function PilotPricing() {
  return (
    <section className="py-24 bg-white">
      <div className="container mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-6">
            One investment. Guaranteed ROI.
          </h2>
          <p className="text-lg text-slate-600">
            Pay once for the pilot. Continue month-to-month if you like the results.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Pilot */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative bg-slate-900 text-white rounded-2xl p-8 overflow-hidden"
          >
            {/* Background decoration */}
            <div className="absolute top-0 right-0 w-40 h-40 bg-primary/20 rounded-full blur-[80px]" />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 text-primary text-sm font-medium mb-4">
                <Sparkles className="w-3.5 h-3.5" />
                30-Day Pilot
              </div>

              <div className="mb-6">
                <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-bold">$2,000</span>
                  <span className="text-slate-400">one-time</span>
                </div>
                <p className="text-slate-400 mt-2">Hit your target or pay $0</p>
              </div>

              <ul className="space-y-3 mb-8">
                {pilotIncludes.map(item => (
                  <li key={item} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <span className="text-slate-200">{item}</span>
                  </li>
                ))}
              </ul>

              <Button size="lg" variant="shiny" className="w-full rounded-full h-12" asChild>
                <a href={FIT_CHECK_QUIZ_URL}>
                  Start Your Pilot
                  <ArrowRight className="ml-2 w-4 h-4" />
                </a>
              </Button>
            </div>
          </motion.div>

          {/* After Pilot */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="bg-slate-50 rounded-2xl p-8 border border-slate-200"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-200 text-slate-600 text-sm font-medium mb-4">
              After Pilot
            </div>

            <div className="mb-6">
              <div className="flex items-baseline gap-2">
                <span className="text-5xl font-bold text-slate-900">$499</span>
                <span className="text-slate-500">/month</span>
              </div>
              <p className="text-slate-500 mt-2">Month-to-month. Cancel anytime. No commitment.</p>
            </div>

            <ul className="space-y-3 mb-8">
              {afterPilotIncludes.map(item => (
                <li key={item} className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                  <span className="text-slate-600">{item}</span>
                </li>
              ))}
            </ul>

            <p className="text-sm text-slate-500 italic">
              Only available after completing the pilot. We want to prove value first.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
