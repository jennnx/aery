import { motion } from 'framer-motion';
import { BarChart3, CheckCircle2, Code2, MessageSquare, Settings2, Wand2 } from 'lucide-react';

const deliverables = [
  {
    icon: CheckCircle2,
    title: 'A live, high-converting quiz on your site',
    description:
      'Fully built with branching logic, lead capture, and AI-powered personalized results. Zero dev work required.',
  },
  {
    icon: MessageSquare,
    title: 'Conversion-focused copy tuned to your brand',
    description:
      'Questions and results written by our team, optimized for leads and matching your voice.',
  },
  {
    icon: Wand2,
    title: 'Strategy designed around your funnel',
    description:
      'We analyze your site, audience, and goals to recommend the highest-impact quiz approach.',
  },
  {
    icon: BarChart3,
    title: 'Daily monitoring with progress updates',
    description:
      'We track performance every day and share updates on Day 1, 3, and 7 so you always know where things stand.',
  },
  {
    icon: Settings2,
    title: 'Continuous optimization for 30 days',
    description: 'We make adjustments throughout the pilot to hit your target. No set-and-forget.',
  },
  {
    icon: Code2,
    title: 'Boss-ready ROI report at the end',
    description:
      'Detailed analysis of leads captured, conversion rates, and clear recommendations for what to do next.',
  },
];

export function WhatYouGet() {
  return (
    <section className="py-24 bg-slate-50">
      <div className="container mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-6">
            What you walk away with
          </h2>
          <p className="text-lg text-slate-600">
            A working lead-gen quiz, proven results, and a clear path forward. We handle it all.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {deliverables.map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <item.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">{item.title}</h3>
              <p className="text-slate-600 text-sm leading-relaxed">{item.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
