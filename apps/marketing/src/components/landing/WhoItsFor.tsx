import { motion } from 'framer-motion';
import { ArrowRight, Building2, CheckCircle2, Globe, TrendingUp } from 'lucide-react';
import { Button } from '../ui/button';

const FIT_CHECK_QUIZ_URL = 'https://quiz.tryaery.com/q/aery-pilot-program-qualification-quiz';

const criteria = [
  {
    icon: Building2,
    text: 'B2B SaaS company',
    detail: 'Selling to businesses, not consumers',
  },
  {
    icon: TrendingUp,
    text: 'Sales-led GTM',
    detail: 'Leads flow to a sales team',
  },
  {
    icon: Globe,
    text: 'Traffic to a high-intent page',
    detail: '1,000+ monthly visitors to a landing page, or ad budget to run a test',
  },
];

export function WhoItsFor() {
  return (
    <section className="py-24 bg-slate-50">
      <div className="container mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-6">You're a fit if...</h2>
          <p className="text-lg text-slate-600">
            We designed this for growth-stage B2B SaaS teams who need pipeline, not experiments.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-2xl mx-auto"
        >
          <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm">
            <ul className="space-y-6">
              {criteria.map((item, i) => (
                <motion.li
                  key={item.text}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.1 * i }}
                  className="flex items-start gap-4"
                >
                  <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
                    <item.icon className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-900 font-semibold">{item.text}</span>
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    </div>
                    <p className="text-sm text-slate-500 mt-0.5">{item.detail}</p>
                  </div>
                </motion.li>
              ))}
            </ul>

            <div className="mt-8 pt-6 border-t border-slate-100">
              <p className="text-sm text-slate-500 mb-1">
                Using <span className="font-medium text-slate-700">HubSpot</span> or{' '}
                <span className="font-medium text-slate-700">Salesforce</span> for CRM
              </p>
            </div>
          </div>

          {/* Escape hatch */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
            className="mt-8 text-center"
          >
            <p className="text-slate-600 mb-4">Not sure if you qualify? Find out in 2 minutes.</p>
            <Button variant="outline" size="lg" className="rounded-full" asChild>
              <a href={FIT_CHECK_QUIZ_URL}>
                Take the Fit-Check Quiz
                <ArrowRight className="ml-2 w-4 h-4" />
              </a>
            </Button>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
