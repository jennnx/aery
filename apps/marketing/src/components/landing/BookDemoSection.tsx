import { motion } from 'framer-motion';
import { ArrowRight, Calendar } from 'lucide-react';
import { Button } from '../ui/button';

export function BookDemoSection() {
  return (
    <section className="py-24 relative overflow-hidden bg-slate-50">
      {/* Decorative Elements */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[400px] bg-radial-gradient from-primary/5 to-transparent opacity-50 blur-[100px] pointer-events-none" />

      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-4xl mx-auto bg-white rounded-3xl p-8 md:p-12 border border-slate-200/60 shadow-2xl shadow-slate-900/5 ring-1 ring-slate-900/5 relative overflow-hidden group/card">
          {/* Subtle Grid Pattern */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-size-[24px_24px] mask-radial-gradient(white,transparent)" />

          {/* Soft Gradient Orbs */}
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/5 rounded-full blur-3xl opacity-0 group-hover/card:opacity-100 transition-opacity duration-1000" />
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl opacity-0 group-hover/card:opacity-100 transition-opacity duration-1000" />

          <div className="flex flex-col md:flex-row items-center justify-between gap-8 md:gap-12 relative z-10">
            <div className="flex-1 text-center md:text-left">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
              >
                <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-3 tracking-tight">
                  Prefer a personal walkthrough?
                </h2>
                <p className="text-slate-600 text-lg leading-relaxed">
                  Book a 15-minute demo with our founders. We'll show you exactly how Aery can
                  qualify your specific traffic.
                </p>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="flex-shrink-0"
            >
              <Button
                size="lg"
                className="rounded-full h-14 px-8 text-base font-semibold bg-slate-900 text-white hover:bg-slate-800 hover:scale-105 transition-all duration-300 shadow-lg shadow-slate-900/20 group"
                asChild
              >
                <a
                  href="https://tidycal.com/tryaery/demo"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Calendar className="mr-2 w-5 h-5 transition-colors" />
                  Book a Demo
                  <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </a>
              </Button>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
