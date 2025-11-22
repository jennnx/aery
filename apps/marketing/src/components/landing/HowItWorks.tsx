import { motion } from 'framer-motion';
import { Code2, Search, Settings2 } from 'lucide-react';

const steps = [
  {
    number: '01',
    title: 'Scan your website',
    description:
      'Enter your URL. Aery analyzes your value proposition, tone, and audience in seconds.',
    icon: Search,
  },
  {
    number: '02',
    title: 'AI builds the quiz',
    description: 'Our AI agents generate a high-converting quiz based on industry best practices.',
    icon: Settings2,
  },
  {
    number: '03',
    title: 'Embed & Convert',
    description:
      'Copy the snippet to your site, or use our hosted webpage. Start capturing qualified leads immediately.',
    icon: Code2,
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-32 bg-slate-50 relative overflow-hidden">
      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center max-w-4xl mx-auto mb-20">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-8 md:mb-10">
            From URL to Lead Gen Engine in minutes
          </h2>
          <p className="text-lg text-slate-600">
            You don't need a developer or a copywriter. <br className="hidden md:block" />
            Aery does the heavy lifting so you can focus on closing deals.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {/* Connecting line for desktop */}
          <div className="hidden md:block absolute top-12 left-[16%] right-[16%] h-0.5 bg-gradient-to-r from-slate-200 via-primary/20 to-slate-200 border-t border-dashed border-slate-300 -z-10" />

          {steps.map((step, i) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.2 }}
              className="relative flex flex-col items-center text-center group"
            >
              <div className="w-24 h-24 rounded-2xl bg-white border border-slate-100 shadow-lg shadow-slate-100 flex items-center justify-center mb-8 group-hover:-translate-y-2 transition-transform duration-300 relative">
                <div className="absolute -inset-1 bg-gradient-to-br from-primary/20 to-emerald-500/20 rounded-2xl blur opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <step.icon className="w-10 h-10 text-primary relative z-10" />
                <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-sm font-bold border-4 border-slate-50">
                  {step.number}
                </div>
              </div>

              <h3 className="text-xl font-bold text-slate-900 mb-3">{step.title}</h3>
              <p className="text-slate-600 leading-relaxed max-w-xs mx-auto">{step.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
