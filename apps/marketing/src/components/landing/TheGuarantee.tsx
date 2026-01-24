import { motion } from 'framer-motion';
import { ArrowRight, HelpCircle, RefreshCcw, Shield, Target } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';

const examples = [
  {
    approach: 'Lead magnet replacement',
    target: '30% more leads from the same traffic',
    tooltip:
      'Your current PDFs and ebooks convert at 2-3%. We replace them with an interactive quiz that captures 30% more leads from the same traffic you are already paying for.',
  },
  {
    approach: 'Exit-intent quiz',
    target: '1% of bouncing visitors captured',
    tooltip:
      'The vast majority of your visitors leave without taking action. We catch them right before they bounce, turning lost traffic into leads you can follow up with tomorrow.',
  },
];

export function TheGuarantee() {
  return (
    <TooltipProvider delayDuration={200}>
      <section className="py-24 bg-slate-900 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[150px] translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-emerald-500/10 rounded-full blur-[120px] -translate-x-1/2 translate-y-1/2" />
        </div>

        <div className="container mx-auto px-6 relative z-10">
          <div className="max-w-3xl mx-auto">
            {/* Single card with the adaptive guarantee */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 md:p-12"
            >
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-white text-sm font-medium mb-6">
                <Shield className="w-4 h-4 text-emerald-400" />
                Performance Guarantee
              </div>

              {/* Headline */}
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
                Hit the target or pay nothing
              </h2>

              {/* Body copy */}
              <p className="text-lg text-slate-300 mb-8 leading-relaxed">
                Every business is different. We'll analyze your site, recommend the highest-impact
                approach, and commit to a specific outcome.
              </p>

              {/* Examples */}
              <div className="space-y-4 mb-8">
                <p className="text-sm text-slate-400 uppercase tracking-wide font-medium">
                  Example targets we might set:
                </p>
                {examples.map((example, i) => (
                  <motion.div
                    key={example.approach}
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.1 * i }}
                    className="flex items-center gap-3"
                  >
                    <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
                      <Target className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="text-white font-medium cursor-help inline-flex items-center gap-1.5 border-b border-dashed border-white/30 hover:border-white/60 transition-colors">
                            {example.approach}
                            <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
                          </span>
                        </TooltipTrigger>
                        <TooltipContent
                          side="top"
                          className="max-w-xs bg-slate-800 text-slate-200 text-sm leading-relaxed p-3 rounded-lg border border-slate-700"
                        >
                          {example.tooltip}
                        </TooltipContent>
                      </Tooltip>
                      <ArrowRight className="w-4 h-4 text-slate-500" />
                      <span className="text-emerald-400 font-semibold">{example.target}</span>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Closer */}
              <p className="text-lg text-white font-medium">
                Miss the target? Full refund. No word games, no fine print.
              </p>
            </motion.div>

            {/* Bottom note */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="mt-8 text-center"
            >
              <div className="inline-flex items-center gap-2 text-slate-400 text-sm">
                <RefreshCcw className="w-4 h-4" />
                We define success metrics together before we start
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </TooltipProvider>
  );
}
