import { motion } from 'framer-motion';
import { FileText, Globe, Shield, TrendingUp, User } from 'lucide-react';
import { cn } from '../../lib/utils';

// 1. AI Quiz That Builds Itself (Blue)
export function FeatureQuizGen() {
  return (
    <div className="w-full h-full relative overflow-hidden bg-slate-50/50 flex flex-col">
      {/* Browser Bar */}
      <div className="w-full h-8 bg-white border-b border-slate-200 flex items-center px-3 gap-2 z-20">
        <div className="flex gap-1">
          <div className="w-2 h-2 rounded-full bg-slate-300" />
          <div className="w-2 h-2 rounded-full bg-slate-300" />
        </div>
        <div className="flex-1 h-5 bg-slate-100 rounded flex items-center px-2">
          <Globe size={10} className="text-slate-400 mr-1" />
          <span className="text-[10px] text-slate-500">website.com</span>
        </div>
      </div>

      {/* Content Area */}
      <div className="relative flex-1 w-full p-4">
        {/* Initial State: Blank/Wireframe */}
        <div className="absolute inset-0 p-4 opacity-50">
          <div className="w-1/3 h-4 bg-slate-200 rounded mb-4" />
          <div className="w-full h-32 bg-slate-100 rounded-lg" />
        </div>

        {/* Final State: Quiz UI */}
        <motion.div
          initial={{ clipPath: 'inset(0 0 100% 0)' }}
          whileInView={{ clipPath: 'inset(0 0 0% 0)' }}
          transition={{ duration: 1.5, ease: 'easeInOut', delay: 0.5 }}
          className="absolute inset-0 bg-white p-4 z-10"
        >
          <div className="w-24 h-6 bg-blue-100 rounded mb-4 flex items-center px-2">
            <div className="w-16 h-2 bg-blue-500 rounded-full" />
          </div>
          <div className="space-y-3">
            <div className="p-3 border border-blue-100 rounded-lg bg-blue-50/50 flex items-center justify-between">
              <div className="w-32 h-2 bg-blue-200 rounded-full" />
              <div className="w-4 h-4 rounded-full border border-blue-300" />
            </div>
            <div className="p-3 border border-slate-100 rounded-lg flex items-center justify-between">
              <div className="w-24 h-2 bg-slate-200 rounded-full" />
              <div className="w-4 h-4 rounded-full border border-slate-200" />
            </div>
          </div>
        </motion.div>

        {/* Scanning Line */}
        <motion.div
          initial={{ top: 0, opacity: 0 }}
          whileInView={{ top: '100%', opacity: [0, 1, 1, 0] }}
          transition={{ duration: 1.5, ease: 'linear', delay: 0.5 }}
          className="absolute left-0 right-0 h-px bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)] z-20"
        />
      </div>
    </div>
  );
}

// 2. Personalized Report for Every Visitor (Purple)
export function FeatureReport() {
  return (
    <div className="w-full h-full relative overflow-hidden bg-slate-50/50 p-6 flex items-center justify-center">
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        className="w-48 bg-white rounded-xl border border-slate-200 shadow-lg p-5 relative rotate-[-2deg] hover:rotate-0 transition-transform duration-300"
      >
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div>
            <div className="w-16 h-2 bg-slate-200 rounded-full mb-1" />
            <div className="w-10 h-2 bg-slate-100 rounded-full" />
          </div>
          {/* Grade Stamp */}
          <motion.div
            initial={{ scale: 2, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.4, type: 'spring' }}
            className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-bold border-2 border-purple-200"
          >
            A
          </motion.div>
        </div>

        {/* List Items */}
        <div className="space-y-3">
          {[
            {
              icon: Shield,
              color: 'text-emerald-500',
              bg: 'bg-emerald-50',
              id: 'shield',
              delay: 0.6,
            },
            {
              icon: TrendingUp,
              color: 'text-blue-500',
              bg: 'bg-blue-50',
              id: 'trending',
              delay: 0.7,
            },
            {
              icon: FileText,
              color: 'text-amber-500',
              bg: 'bg-amber-50',
              id: 'filetext',
              delay: 0.8,
            },
          ].map(Item => (
            <motion.div
              key={Item.id}
              initial={{ x: -10, opacity: 0 }}
              whileInView={{ x: 0, opacity: 1 }}
              transition={{ delay: Item.delay }}
              className="flex items-center gap-3"
            >
              <div
                className={cn(
                  'w-6 h-6 rounded-md flex items-center justify-center',
                  Item.bg,
                  Item.color
                )}
              >
                <Item.icon size={12} />
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full" />
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

// 3. Automatic Lead Qualification (Emerald - Swapped from Amber)
export function FeatureLeadQual() {
  const leads = [
    { name: 'Alex M.', role: 'Student', email: 'alex@gmail.com' },
    { name: 'Sarah J.', role: 'CTO @ TechFlow', email: 'sarah@techflow.io' },
    { name: 'Mike R.', role: 'Freelancer', email: 'mike@hotmail.com' },
  ];

  return (
    <div className="w-full h-full relative overflow-hidden bg-slate-50/50 p-6 flex flex-col justify-center gap-3">
      {leads.map(lead => (
        <motion.div
          key={lead.email}
          className={cn(
            'flex items-center gap-3 p-3 rounded-lg border transition-colors duration-500',
            lead.email === 'sarah@techflow.io' // Middle one is qualified
              ? 'bg-white border-emerald-200 shadow-md'
              : 'bg-slate-50 border-transparent opacity-50'
          )}
        >
          <div
            className={cn(
              'w-8 h-8 rounded-full flex items-center justify-center shrink-0',
              lead.email === 'sarah@techflow.io'
                ? 'bg-emerald-100 text-emerald-600'
                : 'bg-slate-200 text-slate-400'
            )}
          >
            <User size={14} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-0.5">
              <span
                className={cn(
                  'text-xs font-semibold truncate',
                  lead.email === 'sarah@techflow.io' ? 'text-slate-900' : 'text-slate-500'
                )}
              >
                {lead.name}
              </span>
            </div>
            <div
              className={cn(
                'text-[10px] truncate',
                lead.email === 'sarah@techflow.io' ? 'text-slate-500' : 'text-slate-400'
              )}
            >
              {lead.role}
            </div>
          </div>
          {lead.email === 'sarah@techflow.io' && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
              className="px-2 py-1 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-full uppercase tracking-wider shrink-0"
            >
              Qualified
            </motion.div>
          )}
        </motion.div>
      ))}
    </div>
  );
}

// 4. Advanced Analytics (Amber - Swapped from Emerald)
export function FeatureAnalytics() {
  return (
    <div className="w-full h-full relative overflow-hidden bg-slate-50/50 flex items-end pb-0">
      <div className="w-full h-3/4 px-6 relative">
        {/* Chart Line */}
        <svg
          className="w-full h-full overflow-visible"
          preserveAspectRatio="none"
          viewBox="0 0 100 100"
        >
          <title>Analytics chart showing growth trend</title>
          <defs>
            <linearGradient id="amberGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </linearGradient>
          </defs>
          <motion.path
            d="M0,100 L0,60 C20,60 20,80 40,70 C60,60 60,30 80,40 C90,45 90,20 100,10 L100,100 Z"
            fill="url(#amberGradient)"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 1 }}
          />
          <motion.path
            d="M0,60 C20,60 20,80 40,70 C60,60 60,30 80,40 C90,45 90,20 100,10"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="2" // Thinner line
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            transition={{ duration: 1.5, ease: 'easeInOut' }}
          />
        </svg>

        {/* Tooltip */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2 }}
          className="absolute top-[-10%] right-[5%] bg-amber-500 text-white text-xs font-bold px-2 py-1 rounded shadow-lg"
        >
          +124%
        </motion.div>
      </div>
    </div>
  );
}

// 5. Realtime CRM Sync (Pink)
export function FeatureSync() {
  return (
    <div className="w-full h-full relative overflow-hidden bg-slate-50/50 flex items-center justify-center">
      {/* Center Node */}
      <div className="relative z-10 w-12 h-12 bg-white rounded-xl shadow-lg border border-pink-100 flex items-center justify-center">
        <div className="w-6 h-6 bg-pink-500 rounded-lg" />
      </div>

      {/* Orbiting Nodes */}
      {[0, 120, 240].map(deg => (
        <motion.div
          key={`orbit-${deg}`}
          className="absolute w-full h-full flex items-center justify-center"
          style={{ rotate: deg }}
        >
          <div className="w-32 h-px bg-gradient-to-r from-pink-200 to-transparent absolute left-1/2 top-1/2 origin-left -translate-y-1/2" />
          <motion.div
            initial={{ x: 50, opacity: 0 }}
            whileInView={{ x: 80, opacity: 1 }}
            transition={{ delay: 0.2 + (deg / 120) * 0.2, duration: 0.5 }}
            className="absolute left-1/2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-lg shadow-sm border border-slate-100 flex items-center justify-center"
            style={{ rotate: -deg }} // Counter-rotate to keep upright
          >
            <div className="w-4 h-4 bg-slate-200 rounded-sm" />
          </motion.div>

          {/* Moving Packet */}
          <motion.div
            animate={{ x: [0, 80], opacity: [0, 1, 0] }}
            transition={{ duration: 2, repeat: Infinity, delay: (deg / 120) * 0.5, ease: 'linear' }}
            className="absolute left-1/2 top-1/2 -translate-y-1/2 w-2 h-2 bg-pink-500 rounded-full shadow-[0_0_8px_rgba(236,72,153,0.8)]"
          />
        </motion.div>
      ))}
    </div>
  );
}
