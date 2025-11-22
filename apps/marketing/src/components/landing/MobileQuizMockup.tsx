import { motion } from 'framer-motion';
import { Check, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';

export function MobileQuizMockup() {
  const [activeOption, setActiveOption] = useState<number | null>(null);

  // Auto-select an option for the demo effect
  useEffect(() => {
    const timer = setTimeout(() => {
      setActiveOption(1);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="w-full bg-white flex flex-col relative overflow-hidden">
      {/* Mobile Browser Header */}
      <div className="bg-slate-50 border-b border-slate-100 px-4 py-3 flex items-center justify-center">
        <div className="bg-slate-200/50 rounded-md px-3 py-1 text-[10px] text-slate-400 font-medium flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-slate-300" />
          app.tryaery.com
        </div>
      </div>

      {/* Content */}
      <div className="p-6 flex flex-col relative bg-white min-h-[400px]">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/5 flex items-center justify-center text-primary border border-primary/10">
              <img src="/logo.svg" alt="aery logo" className="w-5 h-5" />
            </div>
            <span className="text-sm font-semibold text-slate-900 tracking-tight">Aery</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-medium text-slate-500">AI Active</span>
          </div>
        </div>

        {/* Question */}
        <div className="space-y-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <span className="text-[10px] font-bold text-primary/80 uppercase tracking-widest mb-3 block">
              Question 1 of 5
            </span>
            <h3 className="text-xl font-medium text-slate-900 leading-tight">
              How does your sales team currently prioritize inbound leads?
            </h3>
          </motion.div>

          {/* Options */}
          <div className="space-y-3">
            {[
              'Manual review',
              'Firmographic data',
              'First come, first served',
              'Lead scoring tool',
            ].map((option, idx) => (
              <motion.button
                key={option}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + idx * 0.1 }}
                onClick={() => setActiveOption(idx)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all duration-200 flex items-center justify-between group ${
                  activeOption === idx
                    ? 'border-primary bg-primary/5 shadow-sm ring-1 ring-primary/20'
                    : 'border-slate-200 hover:border-primary/30 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-5 h-5 rounded-md border flex items-center justify-center text-[10px] font-bold transition-colors ${
                      activeOption === idx
                        ? 'bg-primary border-primary text-white'
                        : 'border-slate-200 text-slate-400 bg-white group-hover:border-primary/30 group-hover:text-primary'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </div>
                  <span
                    className={`text-sm font-medium ${activeOption === idx ? 'text-primary' : 'text-slate-700'}`}
                  >
                    {option}
                  </span>
                </div>
                {activeOption === idx && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="text-primary"
                  >
                    <Check className="w-4 h-4" />
                  </motion.div>
                )}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Footer / Progress */}
        <div className="mt-auto pt-8 flex items-center justify-between border-t border-slate-50">
          <div className="flex gap-1">
            <div className="w-8 h-1 rounded-full bg-primary"></div>
            <div className="w-8 h-1 rounded-full bg-slate-100"></div>
            <div className="w-8 h-1 rounded-full bg-slate-100"></div>
          </div>
          <button
            type="button"
            className="text-sm font-medium text-slate-400 flex items-center gap-1 hover:text-slate-900 transition-colors"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
