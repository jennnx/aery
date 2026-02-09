import { AnimatePresence, motion, type Variants } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Check,
  CheckCircle2,
  Globe,
  Menu,
  Minus,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  TrendingUp,
  Users,
  Wand2,
  WandSparkles,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '../../lib/utils';

/* ─────────────────────────── constants ─────────────────────────── */

const PILOT_QUIZ_URL = 'https://quiz.tryaery.com/q/aery-pilot-program-qualification-quiz';
const APP_URL = 'https://app.tryaery.com';
const PILOT_URL = '/pilot';

const COLORS = {
  primary: '#6366f1',
  primaryLight: '#818cf8',
  primaryDark: '#4f46e5',
  emerald: '#10b981',
  emeraldLight: '#34d399',
  slate900: '#0f172a',
  slate800: '#1e293b',
  slate700: '#334155',
  slate600: '#475569',
  slate500: '#64748b',
  slate400: '#94a3b8',
  slate300: '#cbd5e1',
  slate200: '#e2e8f0',
  slate100: '#f1f5f9',
  slate50: '#f8fafc',
  white: '#ffffff',
} as const;

const FONT_HEADING = "'Bricolage Grotesque', sans-serif";
const FONT_BODY = "'Manrope', sans-serif";

/* ─────────────────────────── animation presets ──────────────────── */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: EASE, delay },
  }),
};

const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.2 },
  },
};

const staggerItem: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: EASE },
  },
};

type MarginType = `${number}${'px' | '%'}`;

/* ─────────────────────────── font loader ────────────────────────── */

function FontLoader() {
  return (
    <style
      // biome-ignore lint/security/noDangerouslySetInnerHtml: Required to inject Google Font imports
      dangerouslySetInnerHTML={{
        __html: `@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,200;12..96,300;12..96,400;12..96,500;12..96,600;12..96,700;12..96,800&family=Inter:wght@300;400;500;600;700&family=Manrope:wght@200;300;400;500;600;700;800&display=swap');`,
      }}
    />
  );
}

/* ─────────────────────────── noise texture overlay ──────────────── */

function NoiseOverlay({ opacity = 0.03 }: { opacity?: number }) {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-[9999]"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='1'/%3E%3C/svg%3E")`,
        opacity,
      }}
    />
  );
}

/* ─────────────────────────── background decorations ──────────────── */

function CrosshatchBg({ opacity = 0.025 }: { opacity?: number }) {
  return (
    <div
      className="absolute inset-0 pointer-events-none"
      aria-hidden="true"
      style={{
        opacity,
        backgroundImage: `
          linear-gradient(45deg, #18181b 0.5px, transparent 0.5px),
          linear-gradient(-45deg, #18181b 0.5px, transparent 0.5px)
        `,
        backgroundSize: '24px 24px',
      }}
    />
  );
}

function GradientOrb({
  color,
  size,
  top,
  left,
  right,
  bottom,
  blur = 120,
}: {
  color: string;
  size: number;
  top?: string;
  left?: string;
  right?: string;
  bottom?: string;
  blur?: number;
}) {
  return (
    <div
      className="absolute pointer-events-none rounded-full"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        top,
        left,
        right,
        bottom,
        background: color,
        filter: `blur(${blur}px)`,
      }}
    />
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: NAVBAR
   ═══════════════════════════════════════════════════════════════════ */

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { label: 'Features', href: '#features' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Use Cases', href: '#use-cases' },
  ];

  return (
    <nav
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        scrolled
          ? 'bg-white/70 backdrop-blur-xl border-b border-slate-200/50 shadow-[0_1px_3px_rgba(0,0,0,0.04)] py-3'
          : 'bg-transparent py-5'
      )}
      style={{ fontFamily: FONT_BODY }}
    >
      <div className="mx-auto max-w-7xl px-6 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2">
          <img src="/aery_logo_text_gradient.svg" alt="Aery" className="h-6" />
        </a>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-8">
          {navLinks.map(link => (
            <a
              key={link.label}
              href={link.href}
              className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors duration-200"
            >
              {link.label}
            </a>
          ))}
          <a
            href={APP_URL}
            className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors duration-200"
          >
            Log in
          </a>
          <a
            href={PILOT_URL}
            className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:shadow-lg hover:-translate-y-px"
            style={{
              backgroundColor: COLORS.primary,
              boxShadow: `0 2px 8px ${COLORS.primary}30`,
            }}
          >
            Check If You Qualify
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          className="md:hidden text-slate-700"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="absolute top-full left-0 right-0 bg-white/95 backdrop-blur-xl border-b border-slate-200 shadow-lg p-6 md:hidden flex flex-col gap-5"
          >
            {navLinks.map(link => (
              <a
                key={link.label}
                href={link.href}
                className="text-base font-medium text-slate-600"
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <a
              href={APP_URL}
              className="text-base font-medium text-slate-600"
              onClick={() => setMobileOpen(false)}
            >
              Log in
            </a>
            <a
              href={PILOT_URL}
              className="inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold text-white"
              style={{ backgroundColor: COLORS.primary }}
              onClick={() => setMobileOpen(false)}
            >
              Check If You Qualify
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: HERO + INLINE DASHBOARD MOCKUP
   ═══════════════════════════════════════════════════════════════════ */

const recentLeads = [
  { name: 'Sarah Chen', company: 'Acme Corp', score: 94, time: '2m ago', initial: 'S' },
  { name: 'James Miller', company: 'TechFlow', score: 87, time: '8m ago', initial: 'J' },
  { name: 'Emily Rodriguez', company: 'ScaleUp', score: 91, time: '15m ago', initial: 'E' },
  { name: 'Alex Kim', company: 'Databox', score: 78, time: '22m ago', initial: 'A' },
];

const miniChartData = [32, 50, 42, 68, 60, 78, 74, 88, 82, 94, 90, 98];

function InlineDashboard() {
  return (
    <div
      className="w-full h-full bg-white flex flex-col pointer-events-none select-none"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center border border-indigo-100">
            <img src="/logo.svg" alt="aery" className="w-4 h-4" />
          </div>
          <span
            className="text-sm font-semibold text-slate-900"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            Dashboard
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-medium text-slate-400">Live</span>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4 px-6 py-5">
        {[
          {
            label: 'Leads Today',
            value: '47',
            icon: Users,
            change: '+12%',
            changeColor: 'text-emerald-600',
          },
          {
            label: 'Conversion',
            value: '8.4%',
            icon: TrendingUp,
            change: '+2.1%',
            changeColor: 'text-emerald-600',
          },
          {
            label: 'Avg Score',
            value: '86',
            icon: BarChart3,
            change: '+5',
            changeColor: 'text-emerald-600',
          },
        ].map(stat => (
          <div
            key={stat.label}
            className="bg-slate-50/80 rounded-xl p-4 border border-slate-100/80"
          >
            <div className="flex items-center gap-1.5 mb-2">
              <stat.icon className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-[11px] text-slate-500 font-medium">{stat.label}</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-slate-900">{stat.value}</span>
              <span className={cn('text-[10px] font-semibold', stat.changeColor)}>
                {stat.change}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Main content area */}
      <div className="flex-1 flex px-6 pb-5 gap-5 min-h-0">
        {/* Mini chart */}
        <div className="flex-1 bg-slate-50/50 rounded-xl border border-slate-100/80 p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-700">Leads Over Time</span>
            <span className="text-[10px] text-slate-400 font-medium">Last 12 days</span>
          </div>
          <div className="flex-1 flex items-end gap-[6px]">
            {miniChartData.map((height, i) => (
              <motion.div
                key={`bar-${i}-${height}`}
                className="flex-1 rounded-t-sm"
                style={{
                  background:
                    i === miniChartData.length - 1
                      ? `linear-gradient(to top, ${COLORS.primary}, ${COLORS.primaryLight})`
                      : `linear-gradient(to top, ${COLORS.primary}20, ${COLORS.primary}40)`,
                  height: `${height}%`,
                }}
                initial={{ height: 0 }}
                animate={{ height: `${height}%` }}
                transition={{ duration: 0.5, delay: 0.6 + i * 0.05, ease: 'backOut' }}
              />
            ))}
          </div>
        </div>

        {/* Recent leads table */}
        <div className="w-[55%] bg-slate-50/50 rounded-xl border border-slate-100/80 p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-700">Recent Leads</span>
            <span className="text-[10px] text-slate-400 font-medium">View all</span>
          </div>
          <div className="flex-1 space-y-2">
            {recentLeads.map((lead, idx) => (
              <motion.div
                key={lead.name}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.8 + idx * 0.1 }}
                className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-slate-100/80"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                    style={{
                      background: `linear-gradient(135deg, ${COLORS.primary}, ${COLORS.primaryLight})`,
                    }}
                  >
                    {lead.initial}
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-slate-900">{lead.name}</div>
                    <div className="text-[10px] text-slate-400">{lead.company}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-bold border border-emerald-100">
                    {lead.score}
                  </div>
                  <span className="text-[10px] text-slate-300">{lead.time}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="relative pt-32 pb-10 md:pt-40 md:pb-16 overflow-hidden">
      {/* Background -- subtle dot grid + soft color washes */}
      <div className="absolute inset-0 -z-10 pointer-events-none">
        {/* Dot grid */}
        <div
          className="absolute inset-0"
          aria-hidden="true"
          style={{
            opacity: 0.35,
            backgroundImage: `radial-gradient(circle, ${COLORS.slate300} 0.75px, transparent 0.75px)`,
            backgroundSize: '28px 28px',
          }}
        />
        <GradientOrb color={`${COLORS.primary}10`} size={700} top="-10%" left="15%" blur={150} />
        <GradientOrb
          color={`${COLORS.emerald}08`}
          size={500}
          bottom="-15%"
          right="10%"
          blur={130}
        />
        <GradientOrb
          color={`${COLORS.primaryLight}06`}
          size={400}
          top="30%"
          right="30%"
          blur={110}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-white/85 to-white" />
      </div>

      <div className="mx-auto max-w-7xl px-6 flex flex-col items-center text-center">
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          <div
            className="inline-flex items-center gap-2 mb-8 px-4 py-1.5 rounded-full bg-white/80 backdrop-blur-md border border-slate-200/60 shadow-[0_1px_3px_rgba(0,0,0,0.04)] text-sm font-medium text-slate-600"
            style={{ fontFamily: FONT_BODY }}
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500/10" />
            Done-for-you lead generation for B2B SaaS
          </div>
        </motion.div>

        {/* Heading with gradient underline on "Pipeline" */}
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: EASE }}
          className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-[-0.03em] text-slate-900 max-w-4xl mb-7 leading-[1.08]"
          style={{ fontFamily: FONT_HEADING }}
        >
          Add Verified Leads from Your Existing Traffic in{' '}
          <span className="relative inline-block">
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage: `linear-gradient(135deg, ${COLORS.primary}, ${COLORS.primaryLight})`,
              }}
            >
              30 Days
            </span>
            {/* Animated gradient underline from Test 2 */}
            <motion.span
              className="absolute -bottom-1.5 left-0 right-0 h-[3px] rounded-full"
              style={{
                background: `linear-gradient(90deg, ${COLORS.primary}, ${COLORS.primaryLight})`,
              }}
              initial={{ scaleX: 0, originX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1, delay: 1.2, ease: EASE }}
            />
          </span>
        </motion.h1>

        {/* Subheading */}
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease: EASE }}
          className="text-base md:text-lg text-slate-500 max-w-2xl mb-10 leading-[1.75] font-normal"
          style={{ fontFamily: FONT_BODY }}
        >
          We build and launch your first Aery quiz for you. After the pilot, you run it yourself
          with fast support + SLA.
        </motion.p>

        {/* CTA -- crisper buttons inspired by Test 1 */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3, ease: EASE }}
          className="flex flex-col sm:flex-row items-center gap-4"
        >
          <a
            href={PILOT_QUIZ_URL}
            className="group inline-flex items-center gap-2.5 rounded-lg px-7 py-3.5 text-[15px] font-semibold text-white transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5"
            style={{
              backgroundColor: COLORS.primary,
              boxShadow: `0 4px 14px ${COLORS.primary}30`,
              fontFamily: FONT_BODY,
            }}
          >
            Check If You Qualify
            <span className="text-white/60" style={{ fontFamily: FONT_BODY }}>
              (2 min)
            </span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </a>
          <a
            href={PILOT_URL}
            className="inline-flex items-center gap-2 rounded-lg px-7 py-3.5 text-[15px] font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 transition-all duration-200 hover:shadow-md"
            style={{
              fontFamily: FONT_BODY,
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            }}
          >
            Check If You Qualify
          </a>
        </motion.div>

        {/* Dashboard Mockup */}
        <motion.div
          initial={{ opacity: 0, y: 48 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.5, type: 'spring', bounce: 0.15 }}
          className="mt-14 md:mt-16 w-full max-w-4xl relative"
        >
          {/* The floating mockup -- more elevated shadows */}
          <div
            className="relative rounded-2xl border border-slate-200/80 bg-white/90 backdrop-blur-sm overflow-hidden"
            style={{
              boxShadow:
                '0 20px 60px -12px rgba(0,0,0,0.12), 0 8px 20px -8px rgba(0,0,0,0.06), 0 0 0 1px rgba(0,0,0,0.03)',
            }}
          >
            <div className="aspect-[16/9.5] md:aspect-[16/9]">
              <InlineDashboard />
            </div>
          </div>

          {/* Floating cards - desktop only */}
          <motion.div
            initial={{ opacity: 0, x: -20, y: 10 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ delay: 1.2, duration: 0.6, type: 'spring', bounce: 0.3 }}
            className="hidden lg:flex absolute -left-16 top-12 items-center gap-3 bg-white rounded-xl border border-slate-200 p-3 -rotate-3"
            style={{ boxShadow: '0 8px 30px -8px rgba(0,0,0,0.12)' }}
          >
            <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
              <Check className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-900">New Lead</div>
              <div className="text-[10px] text-slate-400">jdale@acme.co</div>
            </div>
            <div className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-bold border border-emerald-100">
              98
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20, y: -10 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ delay: 1.4, duration: 0.6, type: 'spring', bounce: 0.3 }}
            className="hidden lg:flex absolute -right-12 top-20 items-center gap-3 bg-white rounded-xl border border-slate-200 p-3 rotate-2"
            style={{ boxShadow: '0 8px 30px -8px rgba(0,0,0,0.12)' }}
          >
            <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center">
              <Zap className="w-4 h-4 text-amber-500" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-900">Quiz Ready</div>
              <div className="text-[10px] text-slate-400">Generated in 24s</div>
            </div>
          </motion.div>

          {/* Glow under mockup */}
          <div
            className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-[80%] h-24 blur-[80px] rounded-full -z-10"
            style={{ background: `${COLORS.primary}15` }}
          />
        </motion.div>

        {/* Logo cloud */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.6 }}
          className="mt-14 md:mt-18 w-full"
        >
          <p
            className="text-center text-xs font-medium text-slate-400 uppercase tracking-[0.2em] mb-8"
            style={{ fontFamily: FONT_BODY }}
          >
            Integrates seamlessly with your workflow
          </p>
          <div className="grid grid-cols-3 md:flex md:flex-wrap justify-center items-center gap-8 md:gap-14 opacity-50 grayscale hover:opacity-70 hover:grayscale-0 transition-all duration-700">
            {[
              { src: '/hubspot.svg', alt: 'HubSpot', h: 'h-6 md:h-9' },
              { src: '/openai_full.svg', alt: 'OpenAI', h: 'h-5 md:h-7' },
              { src: '/claude_full.svg', alt: 'Anthropic', h: 'h-5 md:h-7' },
              { src: '/gemini_full.svg', alt: 'Google Gemini', h: 'h-5 md:h-7' },
              { src: '/grok_full.svg', alt: 'Grok', h: 'h-5 md:h-9' },
            ].map(logo => (
              <img
                key={logo.alt}
                src={logo.src}
                alt={logo.alt}
                className={cn(logo.h, 'hover:scale-105 transition-transform mx-auto')}
              />
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: PRICING
   ═══════════════════════════════════════════════════════════════════ */

const pricingSteps = [
  {
    number: '01',
    label: 'Fit-check',
    detail: 'Take a 2-minute quiz to see if Aery is a good fit.',
  },
  {
    number: '02',
    label: 'Pilot',
    detail:
      'We build and run a quiz on your site for 30 days. $2,000 upfront — full refund if we miss the target.',
  },
  {
    number: '03',
    label: 'Core',
    detail:
      'Keep running your quiz on Aery at $499/mo. Unlimited quizzes, self-serve A/B testing, analytics, and support + SLA.',
  },
];

function Pricing() {
  return (
    <section className="py-32 md:py-44 relative overflow-hidden bg-slate-50/60">
      <GradientOrb color={`${COLORS.primary}08`} size={500} top="-20%" left="20%" blur={130} />
      <GradientOrb color={`${COLORS.emerald}06`} size={400} bottom="-15%" right="15%" blur={110} />

      <div className="relative z-10 mx-auto max-w-4xl px-6">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' as MarginType }}
          className="text-center max-w-3xl mx-auto mb-14"
        >
          <motion.p
            variants={fadeUp}
            custom={0}
            className="text-[11px] font-semibold tracking-[0.2em] uppercase mb-4"
            style={{ fontFamily: FONT_BODY, color: COLORS.primary }}
          >
            Start Here
          </motion.p>
          <motion.h2
            variants={fadeUp}
            custom={0.05}
            className="text-3xl md:text-4xl font-bold text-slate-900 mb-5 tracking-tight"
            style={{ fontFamily: FONT_HEADING }}
          >
            From fit-check to qualified pipeline in 3 steps
          </motion.h2>
          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="text-base md:text-lg text-slate-500 leading-[1.75]"
            style={{ fontFamily: FONT_BODY }}
          >
            We prove ROI first, then you run it yourself.
          </motion.p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: EASE }}
          className="rounded-2xl overflow-hidden"
          style={{
            backgroundColor: COLORS.slate900,
            boxShadow: '0 20px 60px -12px rgba(0,0,0,0.2)',
          }}
        >
          <div className="p-10 md:p-14">
            {/* Badge */}
            <div className="text-center mb-10">
              <div
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium"
                style={{
                  backgroundColor: `${COLORS.emerald}20`,
                  color: COLORS.emeraldLight,
                  fontFamily: FONT_BODY,
                }}
              >
                <Shield className="w-3.5 h-3.5" />
                Performance Guaranteed
              </div>
            </div>

            {/* 3-Step Path */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {pricingSteps.map(step => (
                <div key={step.number} className="text-center md:text-left">
                  <div
                    className="inline-flex items-center justify-center w-10 h-10 rounded-full text-sm font-bold text-white mb-4"
                    style={{
                      background: `linear-gradient(135deg, ${COLORS.primary}, ${COLORS.primaryDark})`,
                    }}
                  >
                    {step.number}
                  </div>
                  <h4
                    className="text-lg font-bold text-white mb-2 tracking-tight"
                    style={{ fontFamily: FONT_HEADING }}
                  >
                    {step.label}
                  </h4>
                  <p
                    className="text-sm leading-[1.75]"
                    style={{ color: 'rgba(255,255,255,0.6)', fontFamily: FONT_BODY }}
                  >
                    {step.detail}
                  </p>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="text-center mt-10">
              <a
                href={PILOT_URL}
                className="group inline-flex items-center gap-2.5 rounded-lg px-8 py-3.5 text-[15px] font-semibold text-white transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5"
                style={{
                  backgroundColor: COLORS.primary,
                  boxShadow: `0 4px 20px ${COLORS.primary}40`,
                  fontFamily: FONT_BODY,
                }}
              >
                See Pilot Details &amp; Pricing
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: HOW IT WORKS (Redesigned -- beautiful + clear)
   ═══════════════════════════════════════════════════════════════════ */

const steps = [
  {
    number: '01',
    title: 'Strategy call',
    description:
      'We analyze your site, traffic, and goals. Together we pick the highest-impact quiz approach and set a performance target.',
    icon: Search,
    accent: `${COLORS.primary}10`,
    accentBorder: `${COLORS.primary}20`,
  },
  {
    number: '02',
    title: 'We build, you approve',
    description:
      'We deliver a fully built, conversion-optimized quiz within 24 hours. You review it once and approve when ready.',
    icon: Wand2,
    accent: `${COLORS.emerald}10`,
    accentBorder: `${COLORS.emerald}20`,
  },
  {
    number: '03',
    title: 'Launch & prove ROI',
    description:
      'The quiz goes live on your site. We monitor daily and optimize for 30 days. Leads flow to your CRM automatically.',
    icon: BarChart3,
    accent: '#fef3c710',
    accentBorder: '#fef3c730',
  },
];

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="py-32 md:py-44 relative overflow-hidden"
      style={{ backgroundColor: COLORS.slate900 }}
    >
      {/* Background texture */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          opacity: 0.03,
          backgroundImage: `
            linear-gradient(45deg, rgba(255,255,255,0.5) 0.5px, transparent 0.5px),
            linear-gradient(-45deg, rgba(255,255,255,0.5) 0.5px, transparent 0.5px)
          `,
          backgroundSize: '28px 28px',
        }}
      />
      {/* Ambient glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] rounded-full pointer-events-none"
        style={{ background: `radial-gradient(circle, ${COLORS.primary}10, transparent 70%)` }}
      />

      <div className="mx-auto max-w-6xl px-6 relative z-10">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' as MarginType }}
          className="text-center max-w-3xl mx-auto mb-20"
        >
          <motion.p
            variants={fadeUp}
            custom={0}
            className="text-[11px] font-semibold tracking-[0.2em] uppercase mb-4"
            style={{ fontFamily: FONT_BODY, color: COLORS.primaryLight }}
          >
            How It Works
          </motion.p>
          <motion.h2
            variants={fadeUp}
            custom={0.05}
            className="text-3xl md:text-4xl lg:text-[2.75rem] font-bold text-white mb-5 tracking-tight leading-tight"
            style={{ fontFamily: FONT_HEADING }}
          >
            How the Aery Pilot works
          </motion.h2>
          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="text-base md:text-lg leading-[1.75]"
            style={{ color: 'rgba(255,255,255,0.55)', fontFamily: FONT_BODY }}
          >
            We handle everything end-to-end. Your time investment: about 90 minutes total.
          </motion.p>
        </motion.div>

        {/* Timeline container */}
        <div className="relative">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-6">
            {steps.map((step, i) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.6, ease: EASE }}
                className="relative z-10 flex flex-col items-center text-center group"
              >
                {/* Icon container -- elevated glass card */}
                <div className="relative mb-8">
                  <div
                    className="w-[100px] h-[100px] rounded-2xl flex items-center justify-center transition-all duration-500 group-hover:-translate-y-1"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      boxShadow: '0 8px 32px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.06)',
                    }}
                  >
                    <step.icon className="w-9 h-9" style={{ color: COLORS.primaryLight }} />
                  </div>
                  {/* Number badge */}
                  <div
                    className="absolute -top-2.5 -right-2.5 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white border-4"
                    style={{
                      background: `linear-gradient(135deg, ${COLORS.primary}, ${COLORS.primaryDark})`,
                      borderColor: COLORS.slate900,
                    }}
                  >
                    {step.number}
                  </div>
                  {/* Hover glow */}
                  <div
                    className="absolute -inset-3 rounded-2xl blur-xl opacity-0 group-hover:opacity-30 transition-opacity duration-500 -z-10"
                    style={{ background: COLORS.primary }}
                  />
                </div>

                <h3
                  className="text-xl font-bold text-white mb-3 tracking-tight"
                  style={{ fontFamily: FONT_HEADING }}
                >
                  {step.title}
                </h3>
                <p
                  className="max-w-xs mx-auto text-base leading-[1.75]"
                  style={{ color: 'rgba(255,255,255,0.55)', fontFamily: FONT_BODY }}
                >
                  {step.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: FEATURES (Bento Grid with Mini Illustrations)
   ═══════════════════════════════════════════════════════════════════ */

function FeatureQuizGenGraphic() {
  return (
    <div className="w-full h-full relative overflow-hidden bg-gradient-to-br from-blue-50/50 to-slate-50/50 flex flex-col">
      <div className="w-full h-7 bg-white/80 border-b border-slate-100 flex items-center px-3 gap-1.5">
        <div className="w-2 h-2 rounded-full bg-slate-200" />
        <div className="w-2 h-2 rounded-full bg-slate-200" />
        <div className="w-2 h-2 rounded-full bg-slate-200" />
        <div className="flex-1 h-4 bg-slate-50 rounded mx-8 flex items-center px-2">
          <Globe size={8} className="text-slate-300 mr-1" />
          <span className="text-[8px] text-slate-400">website.com</span>
        </div>
      </div>
      <div className="relative flex-1 p-4">
        <div className="absolute inset-0 p-4 opacity-30">
          <div className="w-1/3 h-3 bg-slate-200 rounded mb-3" />
          <div className="w-full h-20 bg-slate-100 rounded-lg" />
        </div>
        <motion.div
          initial={{ clipPath: 'inset(0 0 100% 0)' }}
          whileInView={{ clipPath: 'inset(0 0 0% 0)' }}
          transition={{ duration: 1.5, ease: 'easeInOut', delay: 0.3 }}
          viewport={{ once: true }}
          className="absolute inset-0 bg-white p-4 z-10"
        >
          <div className="w-20 h-5 bg-blue-100 rounded mb-3 flex items-center px-2">
            <div className="w-14 h-1.5 bg-blue-500 rounded-full" />
          </div>
          <div className="space-y-2">
            <div className="p-2.5 border border-blue-100 rounded-lg bg-blue-50/50 flex items-center justify-between">
              <div className="w-28 h-1.5 bg-blue-200 rounded-full" />
              <div className="w-3 h-3 rounded-full border-2 border-blue-400 bg-blue-400" />
            </div>
            <div className="p-2.5 border border-slate-100 rounded-lg flex items-center justify-between">
              <div className="w-20 h-1.5 bg-slate-200 rounded-full" />
              <div className="w-3 h-3 rounded-full border-2 border-slate-200" />
            </div>
            <div className="p-2.5 border border-slate-100 rounded-lg flex items-center justify-between">
              <div className="w-24 h-1.5 bg-slate-200 rounded-full" />
              <div className="w-3 h-3 rounded-full border-2 border-slate-200" />
            </div>
          </div>
        </motion.div>
        <motion.div
          initial={{ top: 0, opacity: 0 }}
          whileInView={{ top: '100%', opacity: [0, 1, 1, 0] }}
          transition={{ duration: 1.5, ease: 'linear', delay: 0.3 }}
          viewport={{ once: true }}
          className="absolute left-0 right-0 h-px bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)] z-20"
        />
      </div>
    </div>
  );
}

function FeatureReportGraphic() {
  return (
    <div className="w-full h-full relative overflow-hidden bg-gradient-to-br from-purple-50/50 to-slate-50/50 p-5 flex items-center justify-center">
      <motion.div
        initial={{ y: 30, opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="w-44 bg-white rounded-xl border border-slate-200 shadow-lg p-4 -rotate-[2deg] hover:rotate-0 transition-transform duration-300"
      >
        <div className="flex justify-between items-start mb-3">
          <div>
            <div className="w-14 h-1.5 bg-slate-200 rounded-full mb-1.5" />
            <div className="w-8 h-1.5 bg-slate-100 rounded-full" />
          </div>
          <motion.div
            initial={{ scale: 2, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4, type: 'spring' }}
            className="w-9 h-9 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-bold text-sm border-2 border-purple-200"
          >
            A
          </motion.div>
        </div>
        <div className="space-y-2.5">
          {[
            { color: 'text-emerald-500 bg-emerald-50', delay: 0.5 },
            { color: 'text-blue-500 bg-blue-50', delay: 0.6 },
            { color: 'text-amber-500 bg-amber-50', delay: 0.7 },
          ].map(item => (
            <motion.div
              key={item.color}
              initial={{ x: -8, opacity: 0 }}
              whileInView={{ x: 0, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: item.delay }}
              className="flex items-center gap-2.5"
            >
              <div className={cn('w-5 h-5 rounded flex items-center justify-center', item.color)}>
                <Check size={10} />
              </div>
              <div className="flex-1 h-1.5 bg-slate-100 rounded-full" />
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

function FeatureLeadQualGraphic() {
  const leads = [
    { name: 'Alex M.', role: 'Student', qualified: false },
    { name: 'Sarah J.', role: 'CTO @ TechFlow', qualified: true },
    { name: 'Mike R.', role: 'Freelancer', qualified: false },
  ];

  return (
    <div className="w-full h-full relative overflow-hidden bg-gradient-to-br from-emerald-50/50 to-slate-50/50 p-4 flex flex-col justify-center gap-2.5">
      {leads.map(lead => (
        <div
          key={lead.name}
          className={cn(
            'flex items-center gap-2.5 p-2.5 rounded-lg border transition-all',
            lead.qualified
              ? 'bg-white border-emerald-200 shadow-sm'
              : 'bg-slate-50/80 border-transparent opacity-45'
          )}
        >
          <div
            className={cn(
              'w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold',
              lead.qualified ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-200 text-slate-400'
            )}
          >
            {lead.name[0]}
          </div>
          <div className="flex-1 min-w-0">
            <span
              className={cn(
                'text-[11px] font-semibold',
                lead.qualified ? 'text-slate-900' : 'text-slate-400'
              )}
            >
              {lead.name}
            </span>
            <div className={cn('text-[9px]', lead.qualified ? 'text-slate-500' : 'text-slate-300')}>
              {lead.role}
            </div>
          </div>
          {lead.qualified && (
            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[9px] font-bold rounded-full uppercase shrink-0">
              Qualified
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function FeatureAnalyticsGraphic() {
  return (
    <div className="w-full h-full relative overflow-hidden bg-gradient-to-br from-amber-50/50 to-slate-50/50 flex items-end pb-0">
      <div className="w-full h-[70%] px-5 relative">
        <svg
          className="w-full h-full overflow-visible"
          preserveAspectRatio="none"
          viewBox="0 0 100 100"
        >
          <title>Analytics chart showing upward growth trend</title>
          <defs>
            <linearGradient id="amberGrad4" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </linearGradient>
          </defs>
          <motion.path
            d="M0,100 L0,60 C20,60 20,80 40,70 C60,60 60,30 80,40 C90,45 90,20 100,10 L100,100 Z"
            fill="url(#amberGrad4)"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          />
          <motion.path
            d="M0,60 C20,60 20,80 40,70 C60,60 60,30 80,40 C90,45 90,20 100,10"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.5, ease: 'easeInOut' }}
          />
        </svg>
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 1.2 }}
          className="absolute top-[-8%] right-[5%] bg-amber-500 text-white text-[10px] font-bold px-2 py-1 rounded shadow-lg"
        >
          +124%
        </motion.div>
      </div>
    </div>
  );
}

function FeatureSyncGraphic() {
  return (
    <div className="w-full h-full relative overflow-hidden bg-gradient-to-br from-pink-50/50 to-slate-50/50 flex items-center justify-center">
      <div className="relative z-10 w-10 h-10 bg-white rounded-xl shadow-lg border border-pink-100 flex items-center justify-center">
        <div
          className="w-5 h-5 rounded-md"
          style={{ background: `linear-gradient(135deg, ${COLORS.primary}, #ec4899)` }}
        />
      </div>
      {[
        { deg: 0, color: '#ff7a59', label: 'H' },
        { deg: 120, color: '#3C8BDC', label: 'P' },
        { deg: 240, color: '#00A1E0', label: 'S' },
      ].map(({ deg, color, label }) => (
        <motion.div
          key={`sync-orbit-${deg}`}
          className="absolute w-full h-full flex items-center justify-center"
          style={{ rotate: deg }}
        >
          <div className="w-28 h-px bg-gradient-to-r from-pink-200 to-transparent absolute left-1/2 top-1/2 origin-left -translate-y-1/2" />
          <motion.div
            initial={{ x: 50, opacity: 0 }}
            whileInView={{ x: 72, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 + (deg / 120) * 0.15, duration: 0.4 }}
            className="absolute left-1/2 top-1/2 -translate-y-1/2 w-7 h-7 bg-white rounded-lg shadow-sm border border-slate-100 flex items-center justify-center"
            style={{ rotate: -deg }}
          >
            <span className="text-[9px] font-bold" style={{ color }}>
              {label}
            </span>
          </motion.div>
          <motion.div
            animate={{ x: [0, 72], opacity: [0, 1, 0] }}
            transition={{ duration: 2, repeat: Infinity, delay: (deg / 120) * 0.4, ease: 'linear' }}
            className="absolute left-1/2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-pink-500 rounded-full shadow-[0_0_6px_rgba(236,72,153,0.7)]"
          />
        </motion.div>
      ))}
    </div>
  );
}

const features = [
  {
    title: 'AI Quiz That Builds Itself',
    description:
      'No more staring at blank pages. Just enter your URL, and have a working quiz in 90 seconds.',
    icon: WandSparkles,
    className: 'md:col-span-3',
    color: 'bg-blue-50 text-blue-600',
    graphic: FeatureQuizGenGraphic,
  },
  {
    title: 'Personalized Report for Every Visitor',
    description:
      'Deliver instant value to your prospects. Every quiz taker gets a unique, AI-generated report full of insights.',
    icon: Zap,
    className: 'md:col-span-3',
    color: 'bg-purple-50 text-purple-600',
    graphic: FeatureReportGraphic,
  },
  {
    title: 'Automatic Lead Qualification',
    description:
      'Identify your best leads instantly. Aery automatically scores every response to prioritize your hottest prospects.',
    icon: CheckCircle2,
    className: 'md:col-span-2',
    color: 'bg-emerald-50 text-emerald-600',
    graphic: FeatureLeadQualGraphic,
  },
  {
    title: 'Advanced Analytics',
    description:
      'Use our analytics platform to assess your ROI, or empower your sales team with step-by-step session replay.',
    icon: BarChart3,
    className: 'md:col-span-2',
    color: 'bg-amber-50 text-amber-600',
    graphic: FeatureAnalyticsGraphic,
  },
  {
    title: 'Realtime CRM Sync',
    description:
      'Sync qualified leads instantly to your CRM. Aery integrates natively with HubSpot, with Salesforce support coming soon.',
    icon: RefreshCw,
    className: 'md:col-span-2',
    color: 'bg-pink-50 text-pink-600',
    graphic: FeatureSyncGraphic,
  },
];

function Features() {
  return (
    <section id="features" className="py-32 md:py-44 relative overflow-hidden bg-white">
      <CrosshatchBg opacity={0.012} />

      <div className="relative mx-auto max-w-7xl px-6">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' as MarginType }}
          className="text-center max-w-3xl mx-auto mb-20"
        >
          <motion.h2
            variants={fadeUp}
            custom={0}
            className="text-3xl md:text-4xl font-bold text-slate-900 mb-5 tracking-tight"
            style={{ fontFamily: FONT_HEADING }}
          >
            Cutting-edge features to unlock your workflow
          </motion.h2>
          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="text-base md:text-lg text-slate-500 leading-[1.75]"
            style={{ fontFamily: FONT_BODY }}
          >
            Aery is more than just a form builder.
            <br className="hidden md:block" />
            It's a complete engine designed to qualify and convert your traffic.
          </motion.p>
        </motion.div>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' as MarginType }}
          className="grid grid-cols-1 md:grid-cols-6 gap-5 md:gap-6"
        >
          {features.map(feature => (
            <motion.div
              key={feature.title}
              variants={staggerItem}
              className={cn(
                'group relative overflow-hidden rounded-xl border border-slate-200 bg-white transition-all duration-300',
                feature.className
              )}
              style={{
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = `${COLORS.primary}25`;
                e.currentTarget.style.boxShadow = `0 12px 40px -12px ${COLORS.primary}12`;
                e.currentTarget.style.transform = 'translateY(-3px)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = COLORS.slate200;
                e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.04)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              {/* Graphic area */}
              <div className="w-full h-44 border-b border-slate-100 relative overflow-hidden">
                <feature.graphic />
              </div>

              {/* Content */}
              <div className="p-7">
                {/* Icon */}
                <div
                  className={cn(
                    'w-11 h-11 rounded-xl flex items-center justify-center mb-5 transition-transform duration-500 group-hover:scale-110',
                    feature.color
                  )}
                >
                  <feature.icon className="w-5 h-5" />
                </div>

                {/* Text */}
                <h3
                  className="text-lg font-bold text-slate-900 mb-2.5 tracking-tight"
                  style={{ fontFamily: FONT_HEADING }}
                >
                  {feature.title}
                </h3>
                <p
                  className="text-slate-500 leading-[1.75] text-base"
                  style={{ fontFamily: FONT_BODY }}
                >
                  {feature.description}
                </p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: USE CASES (Always-visible cards, no tabs)
   ═══════════════════════════════════════════════════════════════════ */

const useCases = [
  {
    id: 'lead-magnet',
    icon: Sparkles,
    title: 'Lead Magnet Replacement',
    tagline: 'Replace your gated PDF',
    description:
      'Your PDF converts 2%. An interactive quiz with personalized results converts 6%+. Same traffic, 3x the leads.',
    stat: 'Target: 30% more leads from the same traffic',
  },
  {
    id: 'exit-intent',
    icon: Users,
    title: 'Exit-Intent Quiz',
    tagline: 'Capture bouncing visitors',
    description:
      '97% of your visitors leave without converting. An exit-intent quiz captures them at the moment of departure — turning lost traffic into qualified leads.',
    stat: 'Target: 1% of bouncing visitors captured',
  },
  {
    id: 'pricing-exit',
    icon: TrendingUp,
    title: 'Pricing/Demo Page Exit Intent',
    tagline: 'Recover high-intent visitors',
    description:
      'Visitors who land on your pricing or demo page are your hottest traffic. Catch the ones who leave before converting with a targeted exit-intent quiz.',
    stat: 'Target: 1% of bouncing high-intent visitors captured',
  },
  {
    id: 'ad-magnet',
    icon: Briefcase,
    title: 'Ad-to-Quiz Replacement',
    tagline: 'Lower your cost per lead',
    description:
      'Replace your LinkedIn ad-to-PDF flow with an ad-to-quiz flow. Interactive quizzes drive higher click-through and better lead quality at a lower CPL.',
    stat: 'Target: lower CPL vs. current ad-to-PDF flow',
  },
];

function UseCases() {
  return (
    <section id="use-cases" className="py-32 md:py-44 relative overflow-hidden bg-slate-50/60">
      <GradientOrb color={`${COLORS.primary}06`} size={700} top="10%" right="-15%" blur={150} />

      <div className="relative mx-auto max-w-6xl px-6 z-10">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' as MarginType }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <motion.p
            variants={fadeUp}
            custom={0}
            className="text-[11px] font-semibold tracking-[0.2em] uppercase mb-4"
            style={{ fontFamily: FONT_BODY, color: COLORS.primary }}
          >
            Entry Points
          </motion.p>
          <motion.h2
            variants={fadeUp}
            custom={0.05}
            className="text-3xl md:text-4xl font-bold text-slate-900 mb-5 tracking-tight"
            style={{ fontFamily: FONT_HEADING }}
          >
            Where Aery plugs into your funnel
          </motion.h2>
          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="text-base md:text-lg text-slate-500 leading-[1.75]"
            style={{ fontFamily: FONT_BODY }}
          >
            Pick the highest-impact entry point for your traffic. We'll build the pilot around it.
          </motion.p>
        </motion.div>

        {/* Always-visible cards */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' as MarginType }}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {useCases.map(uc => (
            <motion.div
              key={uc.id}
              variants={staggerItem}
              className="group relative rounded-xl border p-8 md:p-9 transition-all duration-300 cursor-default flex flex-col"
              style={{
                borderColor: COLORS.slate200,
                backgroundColor: COLORS.white,
                boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.03)',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = `${COLORS.primary}25`;
                e.currentTarget.style.boxShadow = `0 12px 40px -12px ${COLORS.primary}12`;
                e.currentTarget.style.transform = 'translateY(-3px)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = COLORS.slate200;
                e.currentTarget.style.boxShadow =
                  '0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.03)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              {/* Icon */}
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center mb-6"
                style={{ backgroundColor: `${COLORS.primary}08` }}
              >
                <uc.icon className="w-5 h-5" style={{ color: COLORS.primary }} />
              </div>

              {/* Title */}
              <h3
                className="text-xl font-bold text-slate-900 mb-1.5 tracking-tight"
                style={{ fontFamily: FONT_HEADING }}
              >
                {uc.title}
              </h3>
              <p
                className="text-xs font-semibold uppercase tracking-wide mb-5"
                style={{ fontFamily: FONT_BODY, color: COLORS.primary }}
              >
                {uc.tagline}
              </p>

              {/* Description */}
              <p
                className="text-[15px] leading-[1.75] text-slate-500 flex-1"
                style={{ fontFamily: FONT_BODY }}
              >
                {uc.description}
              </p>

              {/* Bottom stat */}
              <div className="pt-6 mt-6 border-t border-slate-100">
                <p
                  className="text-[13px] font-medium"
                  style={{ fontFamily: FONT_BODY, color: COLORS.emerald }}
                >
                  {uc.stat}
                </p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: FAQ (Parallax layout inspired by Test 1)
   ═══════════════════════════════════════════════════════════════════ */

const faqs = [
  {
    q: 'What is the Pilot Program?',
    a: 'A 30-day done-for-you engagement. We build and deploy a high-converting quiz on your site, monitor it daily, and optimize for 30 days. You pay $2,000 upfront — if we miss the agreed performance target, you get a full refund.',
  },
  {
    q: 'What happens after the pilot?',
    a: 'If the pilot works, you move to Core at $499/mo. That gives you quiz hosting, unlimited quizzes, self-serve A/B testing tools, analytics, CRM sync, and support with SLA. Core is self-serve — you run it yourself. Cancel anytime, no commitment.',
  },
  {
    q: 'How does lead qualification work?',
    a: 'Every quiz response is automatically scored based on criteria you define. High-intent leads are flagged and synced to your CRM with full context, so your sales team knows exactly who to prioritize.',
  },
  {
    q: 'What kind of companies is this for?',
    a: 'B2B SaaS companies with sales-led GTM, 1,000+ monthly visitors to a high-intent page, and HubSpot or Salesforce as their CRM. If you actively promote a lead magnet or have a high-traffic pricing/demo page, you are a great fit.',
  },
  {
    q: 'What integrations do you support?',
    a: 'Aery integrates natively with HubSpot. Salesforce support is coming soon. Leads sync in real-time with quiz answers and qualification scores attached.',
  },
  {
    q: 'How can I get in touch?',
    a: 'Take the 2-minute fit-check quiz, or email hello@tryaery.com. We respond within 12 hours.',
  },
];

function FAQItem({
  faq,
  isOpen,
  onToggle,
}: {
  faq: (typeof faqs)[0];
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="border-b border-slate-100 last:border-0">
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center justify-between w-full py-6 text-left group"
      >
        <span
          className="text-base md:text-lg font-semibold text-slate-900 pr-4 group-hover:text-indigo-600 transition-colors"
          style={{ fontFamily: FONT_HEADING }}
        >
          {faq.q}
        </span>
        <div
          className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-colors duration-200"
          style={{ backgroundColor: isOpen ? `${COLORS.primary}10` : COLORS.slate100 }}
        >
          {isOpen ? (
            <Minus className="w-3.5 h-3.5" style={{ color: COLORS.primary }} />
          ) : (
            <Plus className="w-3.5 h-3.5 text-slate-500" />
          )}
        </div>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            className="overflow-hidden"
          >
            <p
              className="pb-6 text-slate-500 leading-[1.75] text-base pr-12"
              style={{ fontFamily: FONT_BODY }}
            >
              {faq.a}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FAQ() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <section className="py-32 md:py-44 bg-white">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 lg:gap-20">
          {/* Left heading -- sticky on desktop for parallax effect */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-32">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-80px' as MarginType }}
              >
                <motion.p
                  variants={fadeUp}
                  custom={0}
                  className="text-[11px] font-semibold tracking-[0.2em] uppercase mb-4"
                  style={{ fontFamily: FONT_BODY, color: COLORS.primary }}
                >
                  FAQ
                </motion.p>
                <motion.h2
                  variants={fadeUp}
                  custom={0.05}
                  className="text-3xl md:text-[2.75rem] font-bold text-slate-900 tracking-tight leading-[1.15]"
                  style={{ fontFamily: FONT_HEADING }}
                >
                  Frequently
                  <br />
                  Asked Questions
                </motion.h2>
                <motion.p
                  variants={fadeUp}
                  custom={0.1}
                  className="mt-5 text-[15px] leading-[1.75] text-slate-500"
                  style={{ fontFamily: FONT_BODY }}
                >
                  Everything you need to know about getting started.
                </motion.p>
              </motion.div>
            </div>
          </div>

          {/* Right accordion */}
          <div className="lg:col-span-8">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1, duration: 0.5, ease: EASE }}
              className="rounded-xl border border-slate-200 p-6 md:p-8"
              style={{
                backgroundColor: COLORS.slate50,
                boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
              }}
            >
              {faqs.map((faq, i) => (
                <FAQItem
                  key={faq.q}
                  faq={faq}
                  isOpen={openIdx === i}
                  onToggle={() => setOpenIdx(openIdx === i ? null : i)}
                />
              ))}
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: CTA (Gradient Mesh + Particles)
   ═══════════════════════════════════════════════════════════════════ */

function FloatingParticle({
  delay,
  x,
  y,
  size,
}: {
  delay: number;
  x: string;
  y: string;
  size: number;
}) {
  return (
    <motion.div
      className="absolute rounded-full bg-white/20"
      style={{ left: x, top: y, width: size, height: size }}
      animate={{
        y: [0, -20, 0],
        opacity: [0.15, 0.4, 0.15],
      }}
      transition={{
        duration: 4 + delay,
        repeat: Infinity,
        ease: 'easeInOut',
        delay,
      }}
    />
  );
}

function CTA() {
  return (
    <section className="py-32 md:py-44 relative overflow-hidden">
      {/* Gradient mesh background */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(135deg, ${COLORS.slate900} 0%, #1a1a3e 40%, ${COLORS.primaryDark} 100%)`,
        }}
      />
      {/* Crosshatch texture */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          opacity: 0.035,
          backgroundImage: `
            linear-gradient(45deg, rgba(255,255,255,0.5) 0.5px, transparent 0.5px),
            linear-gradient(-45deg, rgba(255,255,255,0.5) 0.5px, transparent 0.5px)
          `,
          backgroundSize: '28px 28px',
        }}
      />
      <div
        className="absolute bottom-0 right-0 w-[600px] h-[600px] rounded-full blur-[150px] translate-x-1/4 translate-y-1/4"
        style={{ background: `${COLORS.emerald}20` }}
      />
      <div
        className="absolute top-0 left-0 w-[500px] h-[500px] rounded-full blur-[120px] -translate-x-1/4 -translate-y-1/4"
        style={{ background: `${COLORS.primary}25` }}
      />

      {/* Floating particles */}
      <FloatingParticle delay={0} x="10%" y="20%" size={3} />
      <FloatingParticle delay={1.2} x="25%" y="70%" size={2} />
      <FloatingParticle delay={0.5} x="40%" y="15%" size={4} />
      <FloatingParticle delay={2} x="60%" y="80%" size={2} />
      <FloatingParticle delay={0.8} x="75%" y="30%" size={3} />
      <FloatingParticle delay={1.5} x="85%" y="60%" size={2} />
      <FloatingParticle delay={0.3} x="50%" y="45%" size={3} />
      <FloatingParticle delay={1.8} x="15%" y="55%" size={2} />
      <FloatingParticle delay={2.5} x="90%" y="10%" size={3} />
      <FloatingParticle delay={0.7} x="35%" y="90%" size={2} />

      <div className="mx-auto max-w-4xl px-6 relative z-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <h2
            className="text-3xl md:text-5xl font-bold text-white mb-6 tracking-tight leading-tight"
            style={{ fontFamily: FONT_HEADING }}
          >
            Stop losing visitors.
            <br />
            Start capturing pipeline.
          </h2>
          <p
            className="text-base md:text-lg max-w-2xl mx-auto mb-10 leading-[1.75]"
            style={{ color: 'rgba(255,255,255,0.55)', fontFamily: FONT_BODY }}
          >
            Answer 5 quick questions and we'll schedule your free strategy call within 12 hours.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href={PILOT_QUIZ_URL}
              className="group inline-flex items-center gap-2.5 rounded-lg px-8 py-3.5 text-[15px] font-semibold text-white transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5"
              style={{
                backgroundColor: COLORS.primary,
                boxShadow: `0 4px 20px ${COLORS.primary}40`,
                fontFamily: FONT_BODY,
              }}
            >
              Check If You Qualify
              <span className="text-white/60" style={{ fontFamily: FONT_BODY }}>
                (2 min)
              </span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </a>
            <a
              href={PILOT_URL}
              className="inline-flex items-center gap-2 rounded-lg px-8 py-3.5 text-[15px] font-semibold text-white border border-white/20 hover:border-white/40 hover:bg-white/5 transition-all duration-200"
              style={{ fontFamily: FONT_BODY }}
            >
              Check If You Qualify
            </a>
          </div>
          <p
            className="mt-8 text-sm"
            style={{ color: 'rgba(255,255,255,0.35)', fontFamily: FONT_BODY }}
          >
            5 quick questions. We'll reach out within 12 hours.
          </p>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: FOOTER
   ═══════════════════════════════════════════════════════════════════ */

function Footer() {
  return (
    <footer
      className="bg-white border-t border-slate-100 pt-16 pb-8"
      style={{ fontFamily: FONT_BODY }}
    >
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-14">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-5">
              <img src="/aery_logo_text_gradient.svg" alt="Aery" className="h-5" />
            </div>
            <p className="text-sm text-slate-500 max-w-xs leading-[1.75]">
              Aery helps B2B SaaS teams turn existing traffic into verified leads with interactive
              assessments.
            </p>
          </div>

          {/* Product */}
          <div>
            <h4
              className="text-xs font-semibold text-slate-900 uppercase tracking-wider mb-5"
              style={{ fontFamily: FONT_HEADING }}
            >
              Product
            </h4>
            <ul className="space-y-3 text-sm text-slate-500">
              <li>
                <a href="/#features" className="hover:text-indigo-600 transition-colors">
                  Features
                </a>
              </li>
              <li>
                <a href="/pilot" className="hover:text-indigo-600 transition-colors">
                  Pilot Program
                </a>
              </li>
              <li>
                <a
                  href="https://quiz.tryaery.com/q/quiz-impact-calculator"
                  className="hover:text-indigo-600 transition-colors"
                >
                  Live Demo
                </a>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4
              className="text-xs font-semibold text-slate-900 uppercase tracking-wider mb-5"
              style={{ fontFamily: FONT_HEADING }}
            >
              Company
            </h4>
            <ul className="space-y-3 text-sm text-slate-500">
              <li>
                <a
                  href="mailto:hello@tryaery.com"
                  className="hover:text-indigo-600 transition-colors"
                >
                  Contact
                </a>
              </li>
              <li>
                <a href={APP_URL} className="hover:text-indigo-600 transition-colors">
                  Log in
                </a>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4
              className="text-xs font-semibold text-slate-900 uppercase tracking-wider mb-5"
              style={{ fontFamily: FONT_HEADING }}
            >
              Legal
            </h4>
            <ul className="space-y-3 text-sm text-slate-500">
              <li>
                <a href="/terms" className="hover:text-indigo-600 transition-colors">
                  Terms
                </a>
              </li>
              <li>
                <a href="/privacy" className="hover:text-indigo-600 transition-colors">
                  Privacy
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-slate-100 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-slate-400">
            &copy; {new Date().getFullYear()} Aery CO. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <a
              href="mailto:hello@tryaery.com"
              className="text-xs text-slate-400 hover:text-indigo-600 transition-colors"
            >
              hello@tryaery.com
            </a>
            <a
              href={PILOT_URL}
              className="inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: COLORS.primary }}
            >
              Check If You Qualify
              <ArrowRight className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   MAIN EXPORT
   ═══════════════════════════════════════════════════════════════════ */

export function HomeLanding() {
  return (
    <div
      className="min-h-screen bg-white text-slate-900 antialiased"
      style={{ fontFamily: FONT_BODY }}
    >
      <FontLoader />
      <NoiseOverlay />
      <Navbar />
      <Hero />
      <HowItWorks />
      <Features />
      <UseCases />
      <Pricing />
      <FAQ />
      <CTA />
      <Footer />
    </div>
  );
}
