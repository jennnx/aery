import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '../ui/button';

const FIT_CHECK_QUIZ_URL = 'https://quiz.tryaery.com/q/aery-pilot-program-qualification-quiz';

export function PilotCTA() {
  return (
    <section className="py-24 relative overflow-hidden bg-slate-900">
      {/* Background Gradient */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-900 to-primary/20" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-[120px] translate-x-1/3 translate-y-1/3" />
        <div className="absolute top-0 left-0 w-[400px] h-[400px] bg-primary/10 rounded-full blur-[100px] -translate-x-1/3 -translate-y-1/3" />
      </div>

      <div className="container mx-auto px-6 relative z-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-6 tracking-tight">
            Ready to get started?
          </h2>
          <p className="text-lg text-slate-300 max-w-2xl mx-auto mb-10">
            Answer 5 quick questions and we'll schedule your free strategy call within 12 hours.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              size="lg"
              variant="shiny"
              className="w-full sm:w-auto rounded-full px-8 h-12 font-semibold text-base"
              asChild
            >
              <a href={FIT_CHECK_QUIZ_URL}>
                Get Started
                <ArrowRight className="ml-2 w-4 h-4" />
              </a>
            </Button>
          </div>
          <p className="mt-6 text-sm text-slate-400">
            Or email us directly at{' '}
            <a href="mailto:hello@tryaery.com" className="text-primary hover:underline">
              hello@tryaery.com
            </a>
          </p>
        </motion.div>
      </div>
    </section>
  );
}
