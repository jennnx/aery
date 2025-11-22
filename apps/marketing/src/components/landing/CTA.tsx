import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '../ui/button';

export function CTA() {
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
            Ready to book more qualified demos?
          </h2>
          <p className="text-lg text-slate-300 max-w-2xl mx-auto mb-10">
            Join the fast-growing SaaS companies using Aery to engage and qualify their traffic.
            Start your free trial today.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              size="lg"
              variant="shiny"
              className="w-full sm:w-auto rounded-full px-8 h-12 font-semibold text-base"
              asChild
            >
              <a href="https://gifted-cherry-14.authkit.app/sign-up">
                Start for free <ArrowRight className="ml-2 w-4 h-4" />
              </a>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full sm:w-auto h-12 px-8 rounded-full text-base font-medium bg-transparent border-slate-700 text-white hover:bg-white/10 hover:text-white transition-all"
              asChild
            >
              <a href="https://tidycal.com/tryaery/demo">Book a demo</a>
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
