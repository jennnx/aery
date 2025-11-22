import { motion } from 'framer-motion';
import { ArrowRight, Sparkles, Zap } from 'lucide-react';
import { Button } from '../ui/button';

export function QuizDemo() {
  return (
    <section
      id="demo-quiz"
      className="py-20 md:py-48 bg-slate-900 text-white overflow-hidden relative scroll-mt-18"
    >
      {/* Background Gradients */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-primary/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-accent/20 rounded-full blur-[100px]" />
      </div>

      <div className="container mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-sm font-medium mb-6">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Live Demo
            </div>
            <h2 className="text-3xl md:text-5xl font-bold mb-6 leading-tight">
              Lead Gen Quiz <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-emerald-300">
                Compatibility Audit
              </span>
            </h2>
            <p className="text-lg text-slate-300 mb-8 max-w-md">
              Take a live quiz to see Aery in action. Calculate your company's quiz compatibility
              score and potential lift.
            </p>

            <div className="flex flex-col gap-6">
              <div className="flex items-center gap-4 text-slate-300">
                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-white">Elegant Modern UI</h4>
                  <p className="text-sm">Beautiful design that converts visitors</p>
                </div>
              </div>
              <div className="flex items-center gap-4 text-slate-300">
                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-white">Instant Value</h4>
                  <p className="text-sm">Give users personalized insights immediately</p>
                </div>
              </div>
            </div>
          </div>

          {/* Static Demo Link Card */}
          <div className="relative mx-auto w-full max-w-md">
            <motion.a
              href="https://quiz.tryaery.com/q/quiz-impact-calculator"
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="block group"
            >
              <div className="bg-white rounded-2xl shadow-2xl overflow-hidden min-h-[400px] flex flex-col relative border-4 border-transparent group-hover:border-primary/50 transition-all duration-300">
                {/* Top Bar */}
                <div className="bg-slate-50 border-b border-slate-100 p-4 flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-400/80" />
                    <div className="w-3 h-3 rounded-full bg-amber-400/80" />
                    <div className="w-3 h-3 rounded-full bg-emerald-400/80" />
                  </div>
                  <div className="flex-1 bg-slate-200/50 h-6 rounded-md mx-4" />
                </div>

                {/* Main Content Area (Preview) */}
                <div className="flex-1 bg-slate-50/30 flex flex-col items-center justify-center p-6 md:p-8 text-center relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-emerald-500/5" />

                  <div className="bg-white p-4 rounded-full shadow-lg mb-6 group-hover:scale-110 transition-transform duration-300 relative z-10">
                    <Zap className="w-8 h-8 text-primary fill-primary/20" />
                  </div>

                  <h3 className="text-2xl font-bold text-slate-900 mb-2 relative z-10">
                    Start the Quiz
                  </h3>
                  <p className="text-slate-500 mb-8 relative z-10">
                    Get your personalized AI report
                  </p>

                  <Button className="relative z-10 group-hover:bg-primary/90">
                    Launch Demo <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </div>
              </div>
            </motion.a>
          </div>
        </div>
      </div>
    </section>
  );
}
