import { motion } from 'framer-motion';
import { CheckCircle2, ClipboardCheck, Play, Search } from 'lucide-react';

const steps = [
  {
    number: '01',
    title: 'Fit-check quiz',
    description:
      "Take our 2-minute quiz to see if you're a good match. We'll review your answers and reach out within 12 hours.",
    icon: Search,
  },
  {
    number: '02',
    title: 'Strategy call',
    description:
      "30-minute call to understand your funnel, traffic, and goals. We'll propose the best quiz approach.",
    icon: ClipboardCheck,
  },
  {
    number: '03',
    title: 'We build, you approve',
    description:
      'We create the quiz in under a week. You review it once, request changes, and approve when ready.',
    icon: CheckCircle2,
  },
  {
    number: '04',
    title: 'Launch & monitor',
    description:
      'Quiz goes live on your site. We monitor daily and optimize for 30 days to hit your target.',
    icon: Play,
  },
];

export function PilotHowItWorks() {
  return (
    <section className="py-24 bg-white">
      <div className="container mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-6">How it works</h2>
          <p className="text-lg text-slate-600">
            From fit-check to live quiz in under two weeks. Your total time investment: about 90
            minutes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-6xl mx-auto">
          {steps.map((step, i) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="relative"
            >
              {/* Connector line */}
              {i < steps.length - 1 && (
                <div className="hidden lg:block absolute top-12 left-[60%] w-[80%] h-0.5 bg-gradient-to-r from-slate-200 to-transparent" />
              )}

              <div className="flex flex-col items-center text-center">
                <div className="w-24 h-24 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center mb-6 relative">
                  <step.icon className="w-10 h-10 text-primary" />
                  <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-sm font-bold">
                    {step.number}
                  </div>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{step.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed max-w-xs">
                  {step.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
