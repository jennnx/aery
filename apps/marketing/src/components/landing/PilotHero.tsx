import { motion } from 'framer-motion';
import { ArrowRight, Shield } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';

const FIT_CHECK_QUIZ_URL = 'https://quiz.tryaery.com/q/aery-pilot-program-qualification-quiz';

export function PilotHero() {
  return (
    <section className="relative pt-32 pb-20 md:pt-48 md:pb-32 overflow-hidden">
      {/* Background Decoration */}
      <div className="absolute inset-0 -z-10 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] bg-size-[16px_16px] mask-[radial-gradient(ellipse_at_center,black_60%,transparent_100%)] opacity-50" />
        <div className="absolute inset-0 bg-linear-to-b from-transparent via-accent-emerald/20 to-accent-emerald/30" />
      </div>

      <div className="container mx-auto px-6 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Badge
            variant="default"
            className="mb-8 px-4 py-1.5 text-sm font-medium bg-white/80 backdrop-blur-md border border-slate-200/60 shadow-sm text-slate-600 hover:bg-white transition-colors ring-1 ring-slate-200/50"
          >
            <Shield className="w-3.5 h-3.5 text-emerald-500 mr-2 shrink-0" />
            Performance guaranteed or your money back
          </Badge>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight text-slate-900 max-w-4xl mb-8 leading-[1.1]"
        >
          30 Days to Prove <br />
          <span className="text-primary">More Pipeline</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-lg md:text-xl text-slate-600 max-w-2xl mb-12 leading-relaxed"
        >
          We build your quiz in under a week. You approve it once. We run it for 30 days with a
          specific performance target. Miss it? Full refund.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center gap-5 w-full sm:w-auto"
        >
          <Button
            size="lg"
            variant="shiny"
            className="w-full sm:w-auto rounded-full px-8 h-12 font-semibold tracking-wide shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all duration-300"
            asChild
          >
            <a href={FIT_CHECK_QUIZ_URL}>
              Check If You Qualify
              <span className="ml-2 text-primary-foreground/70">(2 min)</span>
              <ArrowRight className="ml-2 w-4 h-4" />
            </a>
          </Button>
        </motion.div>
      </div>
    </section>
  );
}
