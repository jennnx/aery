import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Sparkles,
  Users,
  XCircle,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '../../lib/utils';

const useCases = [
  {
    id: 'conversion',
    label: 'Conversion',
    icon: Users,
    color: 'from-primary/20 to-primary/40',
    lightColor: 'bg-primary',
    title: 'Stop losing 98% of your traffic',
    description:
      "Static forms and eBooks don't work like they used to. Replace them with interactive quizzes that engage visitors instantly. Quizzes and assessments perform 3x better than static PDFs or eBooks.",
    benefits: ['Replace static PDFs', 'Engage cold traffic', 'Increase conversion rate'],
  },
  {
    id: 'qualification',
    label: 'Qualification',
    icon: Briefcase,
    color: 'from-emerald-100 to-emerald-200/50',
    lightColor: 'bg-emerald-500',
    title: 'Protect your sales calendar',
    description:
      'Stop drowning your AEs in bad leads. Aery acts as your gatekeeper, automatically scoring prospects with rich user provided data.',
    benefits: [
      'Auto-score every lead',
      'Enrich leads with zero-party data',
      'Real-time sync to your CRM',
    ],
  },
  {
    id: 'activation',
    label: 'Activation',
    icon: Zap,
    color: 'from-purple-200/50 to-purple-300/80',
    lightColor: 'bg-purple-500',
    title: 'Deliver instant value',
    description:
      'Give every prospect a personalized, AI-generated report based on their answers. Build trust and authority before the first sales call happens.',
    benefits: ['Personalized insights', 'Build trust instantly', 'Stand out from your competitors'],
  },
];

export function UseCases() {
  const [activeTab, setActiveTab] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const activeCase = useCases[activeTab];

  if (!activeCase) return null;

  return (
    <section id="use-cases" className="py-32 md:py-48 relative overflow-hidden bg-slate-50">
      {/* Dynamic Background Spotlight */}
      <div className="absolute inset-0 transition-colors duration-1000 ease-in-out">
        <div
          className={cn(
            'absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] opacity-40 blur-[120px] rounded-full bg-linear-to-b transition-all duration-1000',
            activeCase.color
          )}
        />
      </div>

      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-24">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-6">
            Solve your funnel's biggest bottlenecks
          </h2>
          <p className="text-lg text-slate-600">
            Aery plugs into every stage of your revenue funnel without extra ops overhead.
          </p>
        </div>

        {/* Controller Pill */}
        <div className="flex justify-center mb-8 md:mb-24 relative z-20">
          {/* Desktop Tabs */}
          <div className="hidden md:inline-flex p-1.5 rounded-full bg-white border border-slate-200 shadow-sm">
            {useCases.map((useCase, index) => (
              <button
                key={useCase.id}
                onClick={() => setActiveTab(index)}
                type="button"
                className={cn(
                  'relative px-8 py-3 rounded-full text-sm font-medium transition-all duration-300 flex items-center gap-2.5',
                  activeTab === index ? 'text-slate-900' : 'text-slate-500 hover:text-slate-900'
                )}
              >
                {activeTab === index && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 bg-slate-100 rounded-full"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  <useCase.icon className="w-4 h-4" />
                  {useCase.label}
                </span>
              </button>
            ))}
          </div>

          {/* Mobile Glass Select */}
          <div className="md:hidden w-full max-w-xs relative">
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="w-full flex items-center justify-between bg-white/80 backdrop-blur-xl border border-slate-200/60 shadow-lg rounded-xl py-3 pl-4 pr-4 text-slate-900 font-medium transition-all active:scale-[0.99]"
            >
              <span className="flex items-center gap-2">
                {(() => {
                  const Icon = useCases[activeTab]?.icon || Users;
                  return <Icon className="w-4 h-4 text-slate-500" />;
                })()}
                {useCases[activeTab]?.label}
              </span>
              <ChevronDown
                className={cn(
                  'w-4 h-4 text-slate-400 transition-transform duration-300',
                  isOpen && 'rotate-180'
                )}
              />
            </button>

            <AnimatePresence>
              {isOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  transition={{ duration: 0.1, ease: 'easeOut' }}
                  className="absolute top-full left-0 right-0 mt-2 bg-white/90 backdrop-blur-xl border border-slate-200/60 shadow-xl rounded-xl overflow-hidden z-50 flex flex-col p-1"
                >
                  {useCases.map((useCase, index) => (
                    <button
                      type="button"
                      key={useCase.id}
                      onClick={() => {
                        setActiveTab(index);
                        setIsOpen(false);
                      }}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                        activeTab === index
                          ? 'bg-primary/10 text-primary'
                          : 'text-slate-600 hover:bg-slate-100/50'
                      )}
                    >
                      <useCase.icon
                        className={cn(
                          'w-4 h-4',
                          activeTab === index ? 'text-primary' : 'text-slate-400'
                        )}
                      />
                      {useCase.label}
                      {activeTab === index && (
                        <motion.div layoutId="check" className="ml-auto">
                          <CheckCircle2 className="w-4 h-4 text-primary" />
                        </motion.div>
                      )}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Backdrop to close */}
            {isOpen && (
              <button
                type="button"
                className="fixed inset-0 z-40 bg-transparent border-0 p-0 cursor-default"
                onClick={() => setIsOpen(false)}
                onKeyDown={e => {
                  if (e.key === 'Escape' || e.key === 'Enter') {
                    setIsOpen(false);
                  }
                }}
                aria-label="Close menu"
              />
            )}
          </div>
        </div>

        {/* Content Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center max-w-6xl mx-auto">
          {/* Mobile Header (Title + Label) */}
          <div className="lg:hidden order-first text-left">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeCase.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
              >
                <div
                  className={cn(
                    'inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200 text-sm font-medium mb-4 text-slate-700 shadow-sm'
                  )}
                >
                  <div
                    className={cn('w-2 h-2 rounded-full animate-pulse', activeCase.lightColor)}
                  />
                  {activeCase.label}
                </div>
                <h3 className="text-3xl font-bold text-slate-900">{activeCase.title}</h3>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Text Side (Desktop: Order 1, Mobile: Order 3) */}
          <div className="order-last lg:order-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeCase.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.4 }}
              >
                {/* Desktop Header */}
                <div className="hidden lg:block">
                  <div
                    className={cn(
                      'inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200 text-sm font-medium mb-6 text-slate-700 shadow-sm'
                    )}
                  >
                    <div
                      className={cn('w-2 h-2 rounded-full animate-pulse', activeCase.lightColor)}
                    />
                    {activeCase.label}
                  </div>
                  <h3 className="text-3xl font-bold text-slate-900 mb-6">{activeCase.title}</h3>
                </div>

                <p className="text-lg text-slate-600 leading-relaxed mb-8">
                  {activeCase.description}
                </p>
                <ul className="space-y-4">
                  {activeCase.benefits.map((benefit, i) => (
                    <motion.li
                      key={benefit}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 * i }}
                      className="flex items-center gap-3 text-slate-600"
                    >
                      <CheckCircle2
                        className={cn(
                          'w-5 h-5',
                          activeCase.id === 'activation'
                            ? 'text-purple-500'
                            : activeCase.lightColor.replace('bg-', 'text-')
                        )}
                      />
                      {benefit}
                    </motion.li>
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Visual Side (Desktop: Order 2, Mobile: Order 2) */}
          <div className="order-2 lg:order-2 relative h-[400px] perspective-1000">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeCase.id}
                initial={{ opacity: 0, rotateX: 10, y: 20 }}
                animate={{ opacity: 1, rotateX: 0, y: 0 }}
                exit={{ opacity: 0, rotateX: -10, y: -20 }}
                transition={{ duration: 0.5 }}
                className="absolute inset-0"
              >
                <div
                  className={cn(
                    'relative w-full h-full rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden',
                    activeCase.id !== 'activation' && 'p-6'
                  )}
                >
                  {/* Background Grid */}
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-size-[24px_24px]" />

                  {/* Gradient Blob Background */}
                  <div
                    className={cn(
                      'absolute inset-0 opacity-20 bg-radial-gradient from-transparent to-transparent',
                      activeCase.id === 'conversion' && 'from-blue-500/20',
                      activeCase.id === 'qualification' && 'from-emerald-500/20',
                      activeCase.id === 'activation' && 'from-purple-500/20'
                    )}
                  />

                  {/* Capture Visual: Pipeline Flow */}
                  {activeCase.id === 'conversion' && (
                    <div className="relative h-full flex flex-col justify-center items-center gap-4">
                      <div className="flex items-center gap-4 w-full max-w-xs">
                        {/* Source: Traffic */}
                        <div className="w-16 h-16 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center relative z-10">
                          <Users className="text-slate-400" />
                        </div>

                        {/* Animated Connector */}
                        <div className="flex-1 h-1 bg-slate-100 rounded-full relative overflow-hidden">
                          <motion.div
                            initial={{ x: '-100%' }}
                            animate={{ x: '200%' }}
                            transition={{
                              duration: 1.2,
                              repeat: Infinity,
                              ease: 'linear',
                              repeatDelay: 2,
                            }}
                            className="absolute inset-y-0 w-2/3 bg-linear-to-r from-transparent via-indigo-500 to-transparent"
                          />
                        </div>

                        {/* Destination: Appointment Booked */}
                        <div className="w-16 h-16 relative z-10">
                          <div className="absolute inset-0 bg-primary/5 rounded-xl border border-primary/20 flex items-center justify-center shadow-sm overflow-hidden">
                            <CalendarCheck className="text-primary fill-primary/10 w-8 h-8 relative z-10" />

                            {/* Shining Border Effect */}
                            <motion.div
                              animate={{
                                left: ['-100%', '200%'],
                              }}
                              transition={{
                                duration: 2,
                                repeat: Infinity,
                                ease: 'easeInOut',
                                repeatDelay: 1,
                              }}
                              className="absolute inset-0 w-full h-full pointer-events-none"
                              style={{
                                background:
                                  'linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)',
                                opacity: 0.9,
                                transform: 'skewX(-20deg)',
                              }}
                            />
                          </div>

                          {/* Subtle border glow */}
                          <motion.div
                            animate={{ opacity: [0, 0.4, 0] }}
                            transition={{
                              duration: 3,
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                            className="absolute inset-0 rounded-xl border-2 border-primary/30"
                          />
                        </div>
                      </div>
                      <div className="bg-slate-50/80 backdrop-blur-sm border border-slate-200 rounded-lg p-4 w-full max-w-xs mt-4 shadow-sm">
                        <div className="flex justify-between text-sm mb-2">
                          <span className="text-slate-500">Conversion Rate</span>
                          <span className="text-primary font-bold">+32.4%</span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: '85%' }}
                            transition={{ duration: 1, delay: 0.5 }}
                            className="h-full bg-linear-to-r from-primary to-primary/50"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Engage Visual: Personalized Report */}
                  {activeCase.id === 'activation' && (
                    <div className="relative h-full flex items-end justify-center overflow-hidden pb-0">
                      {/* Generating State Overlay/Background Effects */}
                      <motion.div
                        animate={{ opacity: [0, 1, 0] }}
                        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                        className="absolute inset-0 bg-linear-to-t from-purple-500/5 to-transparent pointer-events-none"
                      />

                      {/* The Report Card */}
                      <motion.div
                        initial={{ y: '40%' }}
                        animate={{ y: '0%' }}
                        transition={{
                          duration: 0.8,
                          delay: 3, // Wait for "generation"
                          ease: 'circOut',
                        }}
                        className="w-[85%] bg-white border-x border-t border-slate-200 rounded-t-xl shadow-2xl overflow-hidden relative z-10 -mb-px"
                        style={{ height: '90%' }}
                      >
                        {/* Header Section */}
                        <div className="h-20 bg-slate-50 border-b border-slate-100 flex items-center px-6 gap-4 relative overflow-hidden">
                          <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center shrink-0 relative">
                            {/* Icon Switcher */}
                            <div className="relative w-5 h-5">
                              <motion.div
                                initial={{ opacity: 1, scale: 1 }}
                                animate={{ opacity: 0, scale: 0.5 }}
                                transition={{ delay: 3, duration: 0.2 }}
                                className="absolute inset-0 flex items-center justify-center"
                              >
                                <Loader2 className="w-5 h-5 text-purple-600 animate-spin" />
                              </motion.div>
                              <motion.div
                                initial={{ opacity: 0, scale: 0.5 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 3.1, duration: 0.3, type: 'spring' }}
                                className="absolute inset-0 flex items-center justify-center"
                              >
                                <Sparkles className="w-5 h-5 text-purple-600" />
                              </motion.div>
                            </div>
                          </div>
                          <div className="flex-1 space-y-1.5">
                            {/* Title Transition */}
                            <div className="relative h-5 overflow-hidden">
                              <motion.div
                                initial={{ y: 0, opacity: 1 }}
                                animate={{ y: -20, opacity: 0 }}
                                transition={{ delay: 3, duration: 0.2 }}
                                className="absolute top-0 left-0 text-sm font-medium text-slate-400"
                              >
                                Analyzing response patterns...
                              </motion.div>
                              <motion.div
                                initial={{ y: 20, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: 3.1, duration: 0.2 }}
                                className="absolute top-0 left-0 text-sm font-bold text-slate-900"
                              >
                                Q3 Growth Strategy Analysis
                              </motion.div>
                            </div>

                            {/* Subtitle Loading/Real State */}
                            <div className="relative h-4">
                              {/* Loading Skeleton */}
                              <motion.div
                                initial={{ opacity: 1 }}
                                animate={{ opacity: 0 }}
                                transition={{ delay: 3.1, duration: 0.15 }}
                                className="absolute top-0 left-0 h-3 bg-slate-100 rounded w-1/2"
                              />
                              {/* Real Subtitle */}
                              <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 3.2, duration: 0.3 }}
                                className="absolute top-0 left-0 text-xs text-slate-500 truncate w-full"
                              >
                                Based on 1,240 recent customer interactions
                              </motion.div>
                            </div>
                          </div>

                          {/* Loading Shimmer for Header (Disappears when done) */}
                          <motion.div
                            animate={{ opacity: 0 }}
                            transition={{ delay: 3, duration: 0.15 }}
                            className="absolute inset-0 pointer-events-none"
                          >
                            <motion.div
                              animate={{ x: ['-100%', '200%'] }}
                              transition={{
                                duration: 1.5,
                                repeat: Infinity,
                                ease: 'linear',
                              }}
                              className="absolute inset-0 bg-linear-to-r from-transparent via-white/50 to-transparent"
                            />
                          </motion.div>
                        </div>

                        {/* Content Body */}
                        <div className="p-5 space-y-4 flex flex-col relative">
                          {/* Chart Area */}
                          <div className="flex gap-4 items-end h-24 px-2 border-b border-slate-100 pb-4 relative">
                            {/* Generating State: Pulse Bars */}
                            <motion.div
                              initial={{ opacity: 1 }}
                              animate={{ opacity: 0 }}
                              transition={{ delay: 3, duration: 0.15 }}
                              className="absolute inset-0 flex gap-4 items-end px-2 pb-4 z-10"
                            >
                              {[60, 40, 75, 50, 65].map((h, i) => (
                                <motion.div
                                  key={`ghost-bar-${i}-${h}`}
                                  animate={{
                                    opacity: [0.3, 0.6, 0.3],
                                  }}
                                  style={{ height: `${h}%` }}
                                  transition={{
                                    duration: 1.5,
                                    repeat: Infinity,
                                    delay: i * 0.1,
                                    ease: 'easeInOut',
                                  }}
                                  className="flex-1 bg-slate-100 rounded-t-sm"
                                />
                              ))}
                            </motion.div>

                            {/* Real Charts */}
                            {[40, 70, 50, 90, 60].map((height, i) => (
                              <motion.div
                                key={`chart-bar-${i}-${height}`}
                                initial={{ height: 0 }}
                                animate={{ height: `${height}%` }}
                                transition={{
                                  duration: 0.4,
                                  delay: 3.2 + i * 0.08,
                                  ease: 'backOut',
                                }}
                                className="flex-1 bg-purple-100 rounded-t-sm relative group"
                              >
                                <motion.div
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  transition={{ delay: 3.4 + i * 0.08 }}
                                  className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-medium text-purple-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  {height}%
                                </motion.div>
                                <div className="w-full h-full bg-purple-500/10 rounded-t-sm" />
                              </motion.div>
                            ))}
                          </div>

                          {/* Text Lines */}
                          <div className="space-y-2.5">
                            <motion.div
                              initial={{ width: '60%', opacity: 0.5 }}
                              animate={{ width: '100%', opacity: 1 }}
                              transition={{ delay: 3.2, duration: 0.3 }}
                              className="h-1.5 bg-slate-100 rounded"
                            />
                            <motion.div
                              initial={{ width: '40%', opacity: 0.5 }}
                              animate={{ width: '100%', opacity: 1 }}
                              transition={{ delay: 3.25, duration: 0.3 }}
                              className="h-1.5 bg-slate-100 rounded"
                            />
                            <motion.div
                              initial={{ width: '70%', opacity: 0.5 }}
                              animate={{ width: '90%', opacity: 1 }}
                              transition={{ delay: 3.3, duration: 0.3 }}
                              className="h-1.5 bg-slate-100 rounded"
                            />
                          </div>

                          {/* Action Button */}
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 3.5, duration: 0.3 }}
                            className="pt-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 md:gap-0 border-t border-slate-100"
                          >
                            <div className="text-xs font-medium text-slate-500">
                              Ready to put this to action?
                            </div>
                            <div className="px-3 py-1.5 rounded-md bg-purple-500 text-white text-[10px] font-bold shadow-md shadow-purple-200 hover:bg-purple-600 transition-colors cursor-pointer flex items-center gap-1.5 w-full md:w-auto justify-center md:justify-start">
                              Book Strategy Call
                            </div>
                          </motion.div>
                        </div>

                        {/* Success State Overlay (Fades in when "Done") */}
                        <motion.div
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{
                            delay: 3.2,
                            duration: 0.4,
                            type: 'spring',
                          }}
                          className="absolute top-4 right-4 hidden md:block"
                        >
                          <div className="bg-emerald-500 text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1 shadow-sm">
                            <CheckCircle2 className="w-3 h-3" />
                            READY
                          </div>
                        </motion.div>
                      </motion.div>
                    </div>
                  )}

                  {/* Qualify Visual: The Gatekeeper */}
                  {activeCase.id === 'qualification' && (
                    <div className="relative h-full flex flex-col items-center justify-center gap-4">
                      {/* Calendar Slot 1 - Blocked */}
                      <motion.div
                        initial={{ x: -50, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        className="w-full max-w-xs p-3 rounded-lg border border-red-200 bg-red-50 flex items-center justify-between opacity-60"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                            <XCircle className="w-4 h-4 text-red-500" />
                          </div>
                          <div>
                            <div className="text-xs text-slate-500">Budget &lt; $5k</div>
                            <div className="text-sm text-red-600 font-medium">Disqualified</div>
                          </div>
                        </div>
                      </motion.div>

                      {/* Calendar Slot 2 - Booked */}
                      <motion.div
                        initial={{ x: 50, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.4 }}
                        className="w-full max-w-xs p-3 rounded-lg border border-emerald-200 bg-emerald-50 flex items-center justify-between shadow-sm"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
                            <Calendar className="w-4 h-4 text-emerald-600" />
                          </div>
                          <div>
                            <div className="text-xs text-slate-500">Budget $20k+</div>
                            <div className="text-sm text-emerald-700 font-medium">
                              Meeting Booked
                            </div>
                          </div>
                        </div>
                        <div className="px-2 py-1 rounded bg-emerald-100 text-[10px] text-emerald-700 font-bold uppercase shrink-0 whitespace-nowrap">
                          High Intent
                        </div>
                      </motion.div>
                    </div>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
