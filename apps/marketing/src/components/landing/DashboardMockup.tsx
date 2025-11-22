import { motion } from 'framer-motion';
import { ArrowUpRight, BarChart3, Check, ChevronRight, Users } from 'lucide-react';
import { useEffect, useState } from 'react';

export function DashboardMockup() {
  const [activeOption, setActiveOption] = useState<number | null>(null);

  // Auto-select an option for the demo effect
  useEffect(() => {
    const timer = setTimeout(() => {
      setActiveOption(1);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="w-full h-full bg-white flex flex-col md:flex-row pointer-events-none">
      {/* Left Side: Quiz Interface */}
      <div className="flex-1 p-4 md:p-12 flex flex-col relative bg-white">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 md:mb-12">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/5 flex items-center justify-center text-primary border border-primary/10">
              <img src="/logo.svg" alt="aery logo" />
            </div>
            <span className="text-sm font-semibold text-slate-900 tracking-tight">Aery</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-medium text-slate-500">AI Active</span>
          </div>
        </div>

        {/* Question */}
        <div className="space-y-8 relative z-10 max-w-lg">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <span className="text-[10px] font-bold text-primary/80 uppercase tracking-widest mb-3 block">
              Question 1 of 5
            </span>
            <h3 className="text-xl md:text-3xl font-medium text-slate-900 leading-tight">
              How does your sales team currently prioritize inbound leads?
            </h3>
          </motion.div>

          {/* Options */}
          <div className="space-y-3">
            {[
              'Manual review',
              'Firmographic data (size, industry)',
              'First come, first served',
              'Lead scoring tool',
            ].map((option, idx) => (
              <motion.button
                key={option}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + idx * 0.1 }}
                onClick={() => setActiveOption(idx)}
                className={`w-full text-left p-4 rounded-xl border transition-all duration-200 flex items-center justify-between group ${
                  activeOption === idx
                    ? 'border-primary bg-primary/5 shadow-sm ring-1 ring-primary/20'
                    : 'border-slate-200 hover:border-primary/30 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-6 h-6 rounded-md border flex items-center justify-center text-[11px] font-bold transition-colors ${
                      activeOption === idx
                        ? 'bg-primary border-primary text-white'
                        : 'border-slate-200 text-slate-400 bg-white group-hover:border-primary/30 group-hover:text-primary'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </div>
                  <span
                    className={`text-[15px] font-medium ${activeOption === idx ? 'text-primary' : 'text-slate-700'}`}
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
                    <Check className="w-5 h-5" />
                  </motion.div>
                )}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Footer / Progress */}
        <div className="mt-auto pt-10 flex items-center justify-between border-t border-slate-50">
          <div className="flex gap-1.5">
            <div className="w-12 h-1 rounded-full bg-primary"></div>
            <div className="w-12 h-1 rounded-full bg-slate-100"></div>
            <div className="w-12 h-1 rounded-full bg-slate-100"></div>
          </div>
          <button
            type="button"
            className="text-sm font-medium text-slate-400 flex items-center gap-1 hover:text-slate-900 transition-colors"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Right Side: Premium Visual / Insight Preview */}
      <div className="hidden md:flex w-[45%] bg-slate-50 relative overflow-hidden flex-col border-l border-slate-100">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-slate-50">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
          <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-transparent to-slate-100/50" />
        </div>

        {/* Content Container */}
        <div className="relative z-10 flex-1 flex flex-col justify-center p-8">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-6 mb-6 transform rotate-1 hover:rotate-0 transition-transform duration-500 origin-bottom-right">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                  <Users className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-semibold text-slate-900">Lead Qualified</div>
                  <div className="text-xs text-slate-500">Just now</div>
                </div>
              </div>
              <div className="px-2 py-1 rounded-full bg-emerald-50 text-emerald-600 text-xs font-medium border border-emerald-100">
                High Intent
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Budget</span>
                <span className="font-medium text-slate-900">$50k - $100k</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Timeline</span>
                <span className="font-medium text-slate-900">Immediately</span>
              </div>
              <div className="pt-3 border-t border-slate-100 mt-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Syncing to HubSpot...</span>
                  <Check className="w-3 h-3 text-emerald-500" />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-6 transform -rotate-1 hover:rotate-0 transition-transform duration-500 origin-top-left ml-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                <BarChart3 className="w-4 h-4" />
              </div>
              <span className="text-sm font-semibold text-slate-900">Conversion Rate</span>
            </div>
            <div className="flex items-end gap-2 mb-2">
              <span className="text-3xl font-bold text-slate-900">24.8%</span>
              <span className="text-sm font-medium text-emerald-500 mb-1 flex items-center">
                <ArrowUpRight className="w-3 h-3 mr-0.5" /> 12%
              </span>
            </div>
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-primary w-[65%] rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
