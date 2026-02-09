import { AnimatePresence, motion, type Variants } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Globe,
  HelpCircle,
  Menu,
  MessageSquare,
  Minus,
  Play,
  Plus,
  RefreshCcw,
  Search,
  Settings2,
  Shield,
  Sparkles,
  Target,
  TrendingUp,
  Wand2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/utils';

/* ─────────────────────────── constants ─────────────────────────── */

const FIT_CHECK_QUIZ_URL = 'https://quiz.tryaery.com/q/aery-pilot-program-qualification-quiz';
const APP_URL = 'https://app.tryaery.com';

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

/* ─────────────────────────── floating particle ──────────────────── */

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
        repeat: Number.POSITIVE_INFINITY,
        ease: 'easeInOut',
        delay,
      }}
    />
  );
}

/* ─────────────────────────── custom tooltip ──────────────────────── */

function CustomTooltip({ children, content }: { children: React.ReactNode; content: string }) {
  const [show, setShow] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        ref={triggerRef}
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
        onFocus={() => setShow(true)}
        onBlur={() => setShow(false)}
        className="cursor-help inline-flex items-center bg-transparent border-none p-0 font-inherit text-inherit"
      >
        {children}
      </button>
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50"
          >
            <div
              className="max-w-xs rounded-lg p-3 text-sm leading-relaxed"
              style={{
                backgroundColor: COLORS.slate800,
                color: COLORS.slate200,
                border: `1px solid ${COLORS.slate700}`,
                boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
                fontFamily: FONT_BODY,
              }}
            >
              {content}
            </div>
            {/* Arrow */}
            <div
              className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 -mt-1"
              style={{ backgroundColor: COLORS.slate800 }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </span>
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
    { label: 'What You Get', href: '#what-you-get' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'FAQ', href: '#faq' },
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
            href={FIT_CHECK_QUIZ_URL}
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
              href={FIT_CHECK_QUIZ_URL}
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
   SECTION: HERO
   ═══════════════════════════════════════════════════════════════════ */

function PilotHero() {
  return (
    <section className="relative pt-32 pb-16 md:pt-44 md:pb-28 overflow-hidden">
      {/* Background -- subtle dot grid + soft color washes */}
      <div className="absolute inset-0 -z-10 pointer-events-none">
        <div
          className="absolute inset-0"
          aria-hidden="true"
          style={{
            opacity: 0.35,
            backgroundImage: `radial-gradient(circle, ${COLORS.slate300} 0.75px, transparent 0.75px)`,
            backgroundSize: '28px 28px',
          }}
        />
        <GradientOrb color={`${COLORS.emerald}12`} size={700} top="-10%" left="15%" blur={150} />
        <GradientOrb
          color={`${COLORS.primary}08`}
          size={500}
          bottom="-15%"
          right="10%"
          blur={130}
        />
        <GradientOrb
          color={`${COLORS.emeraldLight}06`}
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
            className="inline-flex items-center gap-2 mb-8 px-4 py-1.5 rounded-full bg-white/80 backdrop-blur-md border border-slate-200/60 shadow-[0_1px_3px_rgba(0,0,0,0.04)] text-sm font-medium"
            style={{ fontFamily: FONT_BODY, color: COLORS.primary }}
          >
            <Sparkles className="w-3.5 h-3.5" style={{ color: COLORS.primary }} />
            Aery Pilot Program
          </div>
        </motion.div>

        {/* Heading */}
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: EASE }}
          className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-[-0.03em] text-slate-900 max-w-4xl mb-7 leading-[1.08]"
          style={{ fontFamily: FONT_HEADING }}
        >
          30 Days to Prove{' '}
          <span className="relative inline-block">
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage: `linear-gradient(135deg, ${COLORS.primary}, ${COLORS.primaryLight})`,
              }}
            >
              More Pipeline
            </span>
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
          className="text-base md:text-lg max-w-2xl mb-10 leading-[1.75] font-normal"
          style={{ fontFamily: FONT_BODY, color: COLORS.slate500 }}
        >
          We build your first quiz within 24 hours and go live within 48 hours of approval. You pay
          $2,000 upfront. We run and optimize it for 30 days. If we miss the agreed target, you get a
          full refund.
        </motion.p>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3, ease: EASE }}
          className="flex flex-col sm:flex-row items-center gap-4"
        >
          <a
            href={FIT_CHECK_QUIZ_URL}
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
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: WHAT YOU GET
   ═══════════════════════════════════════════════════════════════════ */

const deliverables = [
  {
    icon: CheckCircle2,
    title: 'A live, high-converting quiz on your site',
    description:
      'Fully built with branching logic, lead capture, and AI-powered personalized results. Zero dev work required.',
    color: 'bg-emerald-50 text-emerald-600',
  },
  {
    icon: MessageSquare,
    title: 'Conversion-focused copy tuned to your brand',
    description:
      'Questions and results written by our team, optimized for leads and matching your voice.',
    color: 'bg-blue-50 text-blue-600',
  },
  {
    icon: Wand2,
    title: 'Strategy designed around your funnel',
    description:
      'We analyze your site, audience, and goals to recommend the highest-impact quiz approach.',
    color: 'bg-purple-50 text-purple-600',
  },
  {
    icon: BarChart3,
    title: 'Daily monitoring with progress updates',
    description:
      'We track performance every day and share updates on Day 1, 3, and 7 so you always know where things stand.',
    color: 'bg-amber-50 text-amber-600',
  },
  {
    icon: Settings2,
    title: 'Continuous optimization for 30 days',
    description: 'We make adjustments throughout the pilot to hit your target. No set-and-forget.',
    color: 'bg-pink-50 text-pink-600',
  },
  {
    icon: Code2,
    title: 'Boss-ready ROI report at the end',
    description:
      'Detailed analysis of leads captured, conversion rates, and clear recommendations for what to do next.',
    color: 'bg-indigo-50 text-indigo-600',
  },
];

function WhatYouGet() {
  return (
    <section
      id="what-you-get"
      className="py-32 md:py-44 relative overflow-hidden"
      style={{ backgroundColor: COLORS.slate50 }}
    >
      <GradientOrb color={`${COLORS.primary}06`} size={600} top="-10%" right="-10%" blur={140} />
      <GradientOrb color={`${COLORS.emerald}05`} size={400} bottom="-10%" left="10%" blur={110} />

      <div className="relative mx-auto max-w-6xl px-6 z-10">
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
            style={{ fontFamily: FONT_BODY, color: COLORS.primary }}
          >
            What You Get
          </motion.p>
          <motion.h2
            variants={fadeUp}
            custom={0.05}
            className="text-3xl md:text-4xl lg:text-[2.75rem] font-bold tracking-tight mb-5 leading-tight"
            style={{ fontFamily: FONT_HEADING, color: COLORS.slate900 }}
          >
            What you walk away with
          </motion.h2>
          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="text-base md:text-lg leading-[1.75]"
            style={{ fontFamily: FONT_BODY, color: COLORS.slate500 }}
          >
            A working lead-gen quiz, proven results, and a clear path forward.
            <br className="hidden md:block" />
            We handle it all.
          </motion.p>
        </motion.div>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' as MarginType }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {deliverables.map(item => (
            <motion.div
              key={item.title}
              variants={staggerItem}
              className="group relative rounded-xl border p-7 transition-all duration-300"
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
              <div
                className={cn(
                  'w-11 h-11 rounded-xl flex items-center justify-center mb-5 transition-transform duration-500 group-hover:scale-110',
                  item.color
                )}
              >
                <item.icon className="w-5 h-5" />
              </div>
              <h3
                className="text-lg font-bold mb-2.5 tracking-tight"
                style={{
                  fontFamily: FONT_HEADING,
                  color: COLORS.slate900,
                }}
              >
                {item.title}
              </h3>
              <p
                className="leading-[1.75] text-[15px]"
                style={{ fontFamily: FONT_BODY, color: COLORS.slate500 }}
              >
                {item.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: HOW IT WORKS (dark bg, 4-step process)
   ═══════════════════════════════════════════════════════════════════ */

const pilotSteps = [
  {
    number: '01',
    title: 'Fit-check quiz',
    description:
      "Take our 2-minute quiz to see if you're a good match. We'll review your answers and reach out within 12 hours.",
    icon: Search,
  },
  {
    number: '02',
    title: 'Strategy call',
    description:
      "30-minute call to understand your funnel, traffic, and goals. We'll propose the best quiz approach.",
    icon: ClipboardCheck,
  },
  {
    number: '03',
    title: 'We build, you approve',
    description:
      'First quiz delivered within 24 hours. You review it once, request changes, and approve when ready.',
    icon: CheckCircle2,
  },
  {
    number: '04',
    title: 'Launch & monitor',
    description:
      'Go-live within 48 hours of quiz approval and access granted. We monitor daily and optimize for 30 days to hit your target.',
    icon: Play,
  },
];

function PilotHowItWorks() {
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
        style={{
          background: `radial-gradient(circle, ${COLORS.primary}10, transparent 70%)`,
        }}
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
            From fit-check to live quiz in days, not weeks.
          </motion.h2>
          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="text-base md:text-lg leading-[1.75]"
            style={{
              color: 'rgba(255,255,255,0.55)',
              fontFamily: FONT_BODY,
            }}
          >
            Your total time investment: about 90 minutes.
            <br className="hidden md:block" />
            We handle everything else.
          </motion.p>
        </motion.div>

        {/* Steps grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-6">
          {pilotSteps.map((step, i) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15, duration: 0.6, ease: EASE }}
              className="relative z-10 flex flex-col items-center text-center group"
            >
              {/* Icon container */}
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
                style={{
                  color: 'rgba(255,255,255,0.55)',
                  fontFamily: FONT_BODY,
                }}
              >
                {step.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: THE GUARANTEE (dark section with glass card)
   ═══════════════════════════════════════════════════════════════════ */

const guaranteeExamples = [
  {
    approach: 'Lead magnet replacement',
    target: '30% more leads from the same traffic',
    tooltip:
      'Your current PDFs and ebooks convert at 2-3%. We replace them with an interactive quiz that captures 30% more leads from the same traffic you are already paying for.',
  },
  {
    approach: 'Exit-intent quiz',
    target: '1% of bouncing visitors captured',
    tooltip:
      'The vast majority of your visitors leave without taking action. We catch them right before they bounce, turning lost traffic into leads you can follow up with tomorrow.',
  },
];

function TheGuarantee() {
  return (
    <section
      className="py-32 md:py-44 relative overflow-hidden"
      style={{ backgroundColor: COLORS.slate900 }}
    >
      {/* Background decoration */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute inset-0"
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
        <GradientOrb color={`${COLORS.primary}15`} size={500} top="-10%" right="-5%" blur={150} />
        <GradientOrb color={`${COLORS.emerald}12`} size={400} bottom="-10%" left="-5%" blur={120} />
      </div>

      <div className="mx-auto max-w-3xl px-6 relative z-10">
        {/* Glass card */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: EASE }}
          className="rounded-2xl p-8 md:p-12"
          style={{
            backgroundColor: 'rgba(255,255,255,0.05)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(255,255,255,0.1)',
            boxShadow: '0 20px 60px -12px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.06)',
          }}
        >
          {/* Badge */}
          <div
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium mb-6"
            style={{
              backgroundColor: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              color: COLORS.white,
              fontFamily: FONT_BODY,
            }}
          >
            <Shield className="w-4 h-4" style={{ color: COLORS.emeraldLight }} />
            Performance Guarantee
          </div>

          {/* Headline */}
          <h2
            className="text-3xl md:text-4xl font-bold text-white mb-6 tracking-tight"
            style={{ fontFamily: FONT_HEADING }}
          >
            Hit the target or pay nothing
          </h2>

          {/* Body */}
          <p
            className="text-base md:text-lg mb-8 leading-[1.75]"
            style={{
              color: 'rgba(255,255,255,0.6)',
              fontFamily: FONT_BODY,
            }}
          >
            Every business is different. We'll analyze your site, recommend the highest-impact
            approach, and commit to a specific outcome.
          </p>

          {/* Examples */}
          <div className="space-y-4 mb-8">
            <p
              className="text-[11px] font-semibold tracking-[0.2em] uppercase"
              style={{
                fontFamily: FONT_BODY,
                color: COLORS.slate400,
              }}
            >
              Example targets we might set
            </p>
            {guaranteeExamples.map((example, i) => (
              <motion.div
                key={example.approach}
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 * i, duration: 0.5, ease: EASE }}
                className="flex items-center gap-3"
              >
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: `${COLORS.primary}25`,
                  }}
                >
                  <Target className="w-4 h-4" style={{ color: COLORS.primaryLight }} />
                </div>
                <div className="flex items-center flex-wrap gap-x-2 gap-y-1">
                  <CustomTooltip content={example.tooltip}>
                    <span
                      className="text-white font-medium inline-flex items-center gap-1.5 border-b border-dashed border-white/30 hover:border-white/60 transition-colors"
                      style={{ fontFamily: FONT_BODY }}
                    >
                      {example.approach}
                      <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
                    </span>
                  </CustomTooltip>
                  <ArrowRight className="w-4 h-4 text-slate-500" />
                  <span
                    className="font-semibold"
                    style={{
                      color: COLORS.emeraldLight,
                      fontFamily: FONT_BODY,
                    }}
                  >
                    {example.target}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Closer */}
          <p className="text-lg font-medium text-white mb-8" style={{ fontFamily: FONT_BODY }}>
            You pay $2,000 upfront. If we miss the agreed target by day 30, we refund 100% of the
            pilot fee.
          </p>

          {/* Verified Lead Definition (#7) */}
          <div
            className="rounded-xl p-6 mb-6"
            style={{
              backgroundColor: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <p
              className="text-[11px] font-semibold tracking-[0.2em] uppercase mb-4"
              style={{ fontFamily: FONT_BODY, color: COLORS.slate400 }}
            >
              What counts as a "verified lead"
            </p>
            <ul className="space-y-2">
              {[
                'Work email (no personal domains)',
                'Deduped (best effort)',
                'Filtered for junk, spam, and low-quality answers',
                'Synced to your CRM with quiz answers + qualification score',
                'Reported separately from existing conversions (net-new impact)',
              ].map(item => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="w-4 h-4 shrink-0 mt-0.5"
                    style={{ color: COLORS.emeraldLight }}
                  />
                  <span
                    className="text-sm leading-[1.6]"
                    style={{ color: 'rgba(255,255,255,0.65)', fontFamily: FONT_BODY }}
                  >
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Measurement & Attribution (#8) */}
          <div
            className="rounded-xl p-6 mb-6"
            style={{
              backgroundColor: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <p
              className="text-[11px] font-semibold tracking-[0.2em] uppercase mb-4"
              style={{ fontFamily: FONT_BODY, color: COLORS.slate400 }}
            >
              How we measure success
            </p>
            <ul className="space-y-2">
              {[
                'Baseline window: prior 28 days of your existing conversion data',
                'What counts: unique verified leads (see above)',
                'Tracked via: your CRM + Aery analytics dashboard',
                'Pre/post comparison as default measurement method',
                'Minimum traffic threshold agreed during strategy call',
              ].map(item => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="w-4 h-4 shrink-0 mt-0.5"
                    style={{ color: COLORS.emeraldLight }}
                  />
                  <span
                    className="text-sm leading-[1.6]"
                    style={{ color: 'rgba(255,255,255,0.65)', fontFamily: FONT_BODY }}
                  >
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Guarantee Terms Summary (#11) */}
          <div
            className="rounded-xl p-6"
            style={{
              backgroundColor: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <p
              className="text-[11px] font-semibold tracking-[0.2em] uppercase mb-4"
              style={{ fontFamily: FONT_BODY, color: COLORS.slate400 }}
            >
              Pilot guarantee terms (summary)
            </p>
            <ul className="space-y-2 mb-4">
              {[
                'Success metric defined and agreed before kickoff',
                'Measurement method: pre/post with 28-day baseline',
                'Refund issued within 14 business days if target is missed',
                'If traffic drops below the agreed threshold, pilot extends at no cost',
                'Tracking issues caused by site changes are resolved collaboratively',
              ].map(item => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="w-4 h-4 shrink-0 mt-0.5"
                    style={{ color: COLORS.emeraldLight }}
                  />
                  <span
                    className="text-sm leading-[1.6]"
                    style={{ color: 'rgba(255,255,255,0.65)', fontFamily: FONT_BODY }}
                  >
                    {item}
                  </span>
                </li>
              ))}
            </ul>
            <a
              href="/terms#pilot-fees"
              className="text-sm font-medium transition-colors"
              style={{ color: COLORS.primaryLight, fontFamily: FONT_BODY }}
            >
              Full Pilot Guarantee Terms →
            </a>
          </div>
        </motion.div>

        {/* Bottom note */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3, duration: 0.5, ease: EASE }}
          className="mt-8 text-center"
        >
          <div
            className="inline-flex items-center gap-2 text-sm"
            style={{ color: COLORS.slate400, fontFamily: FONT_BODY }}
          >
            <RefreshCcw className="w-4 h-4" />
            We define success metrics together before we start
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: CHOOSE YOUR PILOT TYPE (#6)
   ═══════════════════════════════════════════════════════════════════ */

const pilotTypes = [
  {
    title: 'Replace a gated PDF magnet',
    bestIf: 'You actively promote a lead magnet (PDF, ebook, whitepaper)',
    measure: '30% more leads from the same traffic',
    timeline: 'Go-live within 48 hours of approval',
    icon: Sparkles,
  },
  {
    title: 'Replace exit-intent popup',
    bestIf: 'You have an existing exit popup that underperforms',
    measure: '1% of bouncing visitors captured',
    timeline: 'Go-live within 48 hours of approval',
    icon: Globe,
  },
  {
    title: 'Add exit-intent on pricing/demo pages',
    bestIf: 'You have high-intent pages with 1k+ monthly visitors',
    measure: '1% of bouncing high-intent visitors captured',
    timeline: 'Go-live within 48 hours of approval',
    icon: Target,
  },
  {
    title: 'Ad-to-quiz replacement',
    bestIf: 'You run LinkedIn/paid ads to a gated PDF or whitepaper',
    measure: 'Lower CPL vs. current ad-to-PDF flow',
    timeline: 'Go-live within 48 hours of approval + ad setup',
    icon: TrendingUp,
  },
];

function ChoosePilotType() {
  return (
    <section className="py-32 md:py-44 relative overflow-hidden bg-white">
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
            Pick Your Pilot
          </motion.p>
          <motion.h2
            variants={fadeUp}
            custom={0.05}
            className="text-3xl md:text-4xl lg:text-[2.75rem] font-bold tracking-tight mb-5 leading-tight"
            style={{ fontFamily: FONT_HEADING, color: COLORS.slate900 }}
          >
            Choose your pilot type
          </motion.h2>
          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="text-base md:text-lg leading-[1.75]"
            style={{ fontFamily: FONT_BODY, color: COLORS.slate500 }}
          >
            Pick the entry point that matches your funnel. We'll tailor the pilot around it.
          </motion.p>
        </motion.div>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' as MarginType }}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {pilotTypes.map(pt => (
            <motion.div
              key={pt.title}
              variants={staggerItem}
              className="group relative rounded-xl border p-7 transition-all duration-300"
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
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center mb-5"
                style={{ backgroundColor: `${COLORS.primary}08` }}
              >
                <pt.icon className="w-5 h-5" style={{ color: COLORS.primary }} />
              </div>
              <h3
                className="text-lg font-bold mb-4 tracking-tight"
                style={{ fontFamily: FONT_HEADING, color: COLORS.slate900 }}
              >
                {pt.title}
              </h3>
              <ul className="space-y-2.5">
                <li className="flex items-start gap-2.5">
                  <span
                    className="text-xs font-semibold uppercase tracking-wide shrink-0 mt-0.5"
                    style={{ color: COLORS.slate400, fontFamily: FONT_BODY }}
                  >
                    Best if:
                  </span>
                  <span
                    className="text-sm leading-[1.6]"
                    style={{ color: COLORS.slate600, fontFamily: FONT_BODY }}
                  >
                    {pt.bestIf}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span
                    className="text-xs font-semibold uppercase tracking-wide shrink-0 mt-0.5"
                    style={{ color: COLORS.slate400, fontFamily: FONT_BODY }}
                  >
                    Success:
                  </span>
                  <span
                    className="text-sm font-medium leading-[1.6]"
                    style={{ color: COLORS.emerald, fontFamily: FONT_BODY }}
                  >
                    {pt.measure}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span
                    className="text-xs font-semibold uppercase tracking-wide shrink-0 mt-0.5"
                    style={{ color: COLORS.slate400, fontFamily: FONT_BODY }}
                  >
                    Timeline:
                  </span>
                  <span
                    className="text-sm leading-[1.6]"
                    style={{ color: COLORS.slate600, fontFamily: FONT_BODY }}
                  >
                    {pt.timeline}
                  </span>
                </li>
              </ul>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: WHAT WE NEED FROM YOU (#9)
   ═══════════════════════════════════════════════════════════════════ */

const accessItems = [
  {
    icon: Globe,
    text: 'One web owner with GTM or CMS access',
    detail: 'So we can install the quiz on your site',
  },
  {
    icon: Settings2,
    text: 'One CRM admin (HubSpot access)',
    detail: 'So we can sync leads and set up reporting',
  },
  {
    icon: Wand2,
    text: 'Branding assets (optional)',
    detail: 'Logo, brand colors, fonts — we can pull these from your site if needed',
  },
  {
    icon: BarChart3,
    text: 'Existing lead magnet or popup link (if applicable)',
    detail: 'So we can benchmark current performance for the pilot',
  },
];

function AccessRequirements() {
  return (
    <section className="py-32 md:py-44 relative overflow-hidden bg-white">
      <div className="relative mx-auto max-w-3xl px-6 z-10">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' as MarginType }}
          className="text-center max-w-3xl mx-auto mb-12"
        >
          <motion.p
            variants={fadeUp}
            custom={0}
            className="text-[11px] font-semibold tracking-[0.2em] uppercase mb-4"
            style={{ fontFamily: FONT_BODY, color: COLORS.primary }}
          >
            Requirements
          </motion.p>
          <motion.h2
            variants={fadeUp}
            custom={0.05}
            className="text-3xl md:text-4xl font-bold tracking-tight mb-5 leading-tight"
            style={{ fontFamily: FONT_HEADING, color: COLORS.slate900 }}
          >
            What we need from you
          </motion.h2>
          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="text-base md:text-lg leading-[1.75]"
            style={{ fontFamily: FONT_BODY, color: COLORS.slate500 }}
          >
            Zero dev work required. Here's everything we need to get started.
          </motion.p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: EASE }}
          className="rounded-2xl p-8 md:p-10"
          style={{
            backgroundColor: COLORS.slate50,
            border: `1px solid ${COLORS.slate200}`,
            boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.03)',
          }}
        >
          <ul className="space-y-6">
            {accessItems.map((item, i) => (
              <motion.li
                key={item.text}
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 * i, duration: 0.5, ease: EASE }}
                className="flex items-start gap-4"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${COLORS.primary}10` }}
                >
                  <item.icon className="w-5 h-5" style={{ color: COLORS.primary }} />
                </div>
                <div>
                  <span
                    className="font-semibold"
                    style={{ fontFamily: FONT_HEADING, color: COLORS.slate900 }}
                  >
                    {item.text}
                  </span>
                  <p
                    className="text-sm mt-0.5"
                    style={{ fontFamily: FONT_BODY, color: COLORS.slate500 }}
                  >
                    {item.detail}
                  </p>
                </div>
              </motion.li>
            ))}
          </ul>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: UX SAFETY GUARDRAILS (#10)
   ═══════════════════════════════════════════════════════════════════ */

const guardrails = [
  'Shown only on exit intent (desktop) or equivalent signals (mobile)',
  'Frequency caps — visitors never see the same quiz twice in a session',
  'Kill switch — instantly disable the quiz if anything goes wrong',
  'Performance monitoring — page speed and error tracking throughout',
];

function UXGuardrails() {
  return (
    <section
      className="py-32 md:py-44 relative overflow-hidden"
      style={{ backgroundColor: COLORS.slate50 }}
    >
      <div className="relative mx-auto max-w-3xl px-6 z-10">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' as MarginType }}
          className="text-center max-w-3xl mx-auto mb-12"
        >
          <motion.p
            variants={fadeUp}
            custom={0}
            className="text-[11px] font-semibold tracking-[0.2em] uppercase mb-4"
            style={{ fontFamily: FONT_BODY, color: COLORS.primary }}
          >
            UX Safety
          </motion.p>
          <motion.h2
            variants={fadeUp}
            custom={0.05}
            className="text-3xl md:text-4xl font-bold tracking-tight mb-5 leading-tight"
            style={{ fontFamily: FONT_HEADING, color: COLORS.slate900 }}
          >
            Your site stays safe
          </motion.h2>
          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="text-base md:text-lg leading-[1.75]"
            style={{ fontFamily: FONT_BODY, color: COLORS.slate500 }}
          >
            We take UX and performance seriously. Every pilot includes these guardrails by default.
          </motion.p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: EASE }}
          className="rounded-2xl p-8 md:p-10"
          style={{
            backgroundColor: COLORS.white,
            border: `1px solid ${COLORS.slate200}`,
            boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.03)',
          }}
        >
          <ul className="space-y-4">
            {guardrails.map((item, i) => (
              <motion.li
                key={item}
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 * i, duration: 0.5, ease: EASE }}
                className="flex items-start gap-3"
              >
                <CheckCircle2
                  className="w-5 h-5 shrink-0 mt-0.5"
                  style={{ color: COLORS.emerald }}
                />
                <span
                  className="text-[15px] leading-[1.75]"
                  style={{ fontFamily: FONT_BODY, color: COLORS.slate600 }}
                >
                  {item}
                </span>
              </motion.li>
            ))}
          </ul>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: WHO IT'S FOR
   ═══════════════════════════════════════════════════════════════════ */

const fitCriteria = [
  {
    icon: Building2,
    text: 'B2B SaaS company',
    detail: 'Selling to businesses, not consumers',
  },
  {
    icon: TrendingUp,
    text: 'Sales-led GTM with a reachable demand gen owner',
    detail: 'Leads flow to a sales team and someone owns the funnel',
  },
  {
    icon: Globe,
    text: 'Active lead magnet or high-intent page with 1k+ monthly traffic',
    detail: 'You promote a gated PDF, or have a pricing/demo page with real traffic',
  },
  {
    icon: Settings2,
    text: 'Can route leads into HubSpot',
    detail: 'Salesforce support coming soon',
  },
];

function WhoItsFor() {
  return (
    <section
      className="py-32 md:py-44 relative overflow-hidden"
      style={{ backgroundColor: COLORS.slate50 }}
    >
      <GradientOrb color={`${COLORS.emerald}06`} size={500} top="-10%" right="10%" blur={130} />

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
            Ideal Fit
          </motion.p>
          <motion.h2
            variants={fadeUp}
            custom={0.05}
            className="text-3xl md:text-4xl lg:text-[2.75rem] font-bold tracking-tight mb-5 leading-tight"
            style={{ fontFamily: FONT_HEADING, color: COLORS.slate900 }}
          >
            You're a fit if...
          </motion.h2>
          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="text-base md:text-lg leading-[1.75]"
            style={{ fontFamily: FONT_BODY, color: COLORS.slate500 }}
          >
            We designed this for growth-stage B2B SaaS teams who need pipeline, not experiments.
          </motion.p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: EASE }}
          className="max-w-2xl mx-auto"
        >
          <div
            className="rounded-2xl p-8 md:p-10"
            style={{
              backgroundColor: COLORS.white,
              border: `1px solid ${COLORS.slate200}`,
              boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.03)',
            }}
          >
            <ul className="space-y-6">
              {fitCriteria.map((item, i) => (
                <motion.li
                  key={item.text}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    delay: 0.1 * i,
                    duration: 0.5,
                    ease: EASE,
                  }}
                  className="flex items-start gap-4"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: `${COLORS.emerald}15`,
                    }}
                  >
                    <item.icon className="w-5 h-5" style={{ color: COLORS.emerald }} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="font-semibold"
                        style={{
                          fontFamily: FONT_HEADING,
                          color: COLORS.slate900,
                        }}
                      >
                        {item.text}
                      </span>
                      <CheckCircle2 className="w-4 h-4" style={{ color: COLORS.emerald }} />
                    </div>
                    <p
                      className="text-sm mt-0.5"
                      style={{
                        fontFamily: FONT_BODY,
                        color: COLORS.slate500,
                      }}
                    >
                      {item.detail}
                    </p>
                  </div>
                </motion.li>
              ))}
            </ul>

            <div className="mt-8 pt-6" style={{ borderTop: `1px solid ${COLORS.slate100}` }} />
          </div>

          {/* Escape hatch */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4, duration: 0.5, ease: EASE }}
            className="mt-10 text-center"
          >
            <p
              className="mb-5"
              style={{
                fontFamily: FONT_BODY,
                color: COLORS.slate600,
              }}
            >
              Not sure if you qualify? Find out in 2 minutes.
            </p>
            <a
              href={FIT_CHECK_QUIZ_URL}
              className="inline-flex items-center gap-2 rounded-lg px-7 py-3.5 text-[15px] font-semibold bg-white hover:border-slate-300 transition-all duration-200 hover:shadow-md"
              style={{
                fontFamily: FONT_BODY,
                color: COLORS.slate700,
                border: `1px solid ${COLORS.slate200}`,
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              }}
            >
              Take the Fit-Check Quiz
              <ArrowRight className="w-4 h-4" />
            </a>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: PRICING
   ═══════════════════════════════════════════════════════════════════ */

const pilotIncludes = [
  'Custom quiz strategy & copywriting',
  'Full quiz build with personalized results',
  'Installation on your site',
  '30-day monitoring & optimization',
  'Performance report with recommendations',
  'CRM integration (HubSpot)',
];

const afterPilotIncludes = [
  'Quiz hosting & delivery',
  'Unlimited quizzes',
  'Self-serve A/B testing tools',
  'Analytics & reporting dashboard',
  'CRM sync + lead qualification',
  'Support + SLA',
];

function PilotPricing() {
  return (
    <section id="pricing" className="py-32 md:py-44 relative overflow-hidden bg-white">
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          opacity: 0.012,
          backgroundImage: `
            linear-gradient(45deg, #18181b 0.5px, transparent 0.5px),
            linear-gradient(-45deg, #18181b 0.5px, transparent 0.5px)
          `,
          backgroundSize: '24px 24px',
        }}
      />

      <div className="relative mx-auto max-w-5xl px-6 z-10">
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
            style={{ fontFamily: FONT_BODY, color: COLORS.primary }}
          >
            Pricing
          </motion.p>
          <motion.h2
            variants={fadeUp}
            custom={0.05}
            className="text-3xl md:text-4xl lg:text-[2.75rem] font-bold tracking-tight mb-5 leading-tight"
            style={{ fontFamily: FONT_HEADING, color: COLORS.slate900 }}
          >
            One investment. Guaranteed ROI.
          </motion.h2>
          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="text-base md:text-lg leading-[1.75]"
            style={{ fontFamily: FONT_BODY, color: COLORS.slate500 }}
          >
            Pay once for the pilot. If the pilot works, continue self-serve at $499/mo.
          </motion.p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Pilot card (dark / emphasized) */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: EASE }}
            className="relative rounded-2xl p-8 md:p-10 overflow-hidden"
            style={{ backgroundColor: COLORS.slate900 }}
          >
            {/* Background glow */}
            <div
              className="absolute top-0 right-0 w-40 h-40 rounded-full blur-[80px]"
              style={{ background: `${COLORS.primary}25` }}
            />
            <div
              className="absolute bottom-0 left-0 w-32 h-32 rounded-full blur-[60px]"
              style={{ background: `${COLORS.emerald}15` }}
            />

            <div className="relative z-10">
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium mb-6"
                style={{
                  backgroundColor: `${COLORS.primary}25`,
                  color: COLORS.primaryLight,
                  fontFamily: FONT_BODY,
                }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                30-Day Pilot
              </div>

              <div className="mb-6">
                <div className="flex items-baseline gap-2">
                  <span
                    className="text-5xl font-bold text-white"
                    style={{ fontFamily: FONT_HEADING }}
                  >
                    $2,000
                  </span>
                  <span
                    className="text-base"
                    style={{
                      color: COLORS.slate400,
                      fontFamily: FONT_BODY,
                    }}
                  >
                    one-time
                  </span>
                </div>
                <p
                  className="mt-2 text-base"
                  style={{
                    color: COLORS.slate400,
                    fontFamily: FONT_BODY,
                  }}
                >
                  Hit your target or pay $0
                </p>
              </div>

              <ul className="space-y-3 mb-8">
                {pilotIncludes.map(item => (
                  <li key={item} className="flex items-start gap-3">
                    <CheckCircle2
                      className="w-5 h-5 shrink-0 mt-0.5"
                      style={{ color: COLORS.emeraldLight }}
                    />
                    <span
                      className="text-[15px]"
                      style={{
                        color: 'rgba(255,255,255,0.8)',
                        fontFamily: FONT_BODY,
                      }}
                    >
                      {item}
                    </span>
                  </li>
                ))}
              </ul>

              <a
                href={FIT_CHECK_QUIZ_URL}
                className="group w-full inline-flex items-center justify-center gap-2.5 rounded-lg px-7 py-3.5 text-[15px] font-semibold text-white transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5"
                style={{
                  backgroundColor: COLORS.primary,
                  boxShadow: `0 4px 14px ${COLORS.primary}40`,
                  fontFamily: FONT_BODY,
                }}
              >
                Check If You Qualify
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </a>
            </div>
          </motion.div>

          {/* After Pilot card (light / secondary) */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1, duration: 0.6, ease: EASE }}
            className="rounded-2xl p-8 md:p-10"
            style={{
              backgroundColor: COLORS.slate50,
              border: `1px solid ${COLORS.slate200}`,
              boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.03)',
            }}
          >
            <div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium mb-6"
              style={{
                backgroundColor: COLORS.slate200,
                color: COLORS.slate600,
                fontFamily: FONT_BODY,
              }}
            >
              Core (Self-Serve)
            </div>

            <div className="mb-6">
              <div className="flex items-baseline gap-2">
                <span
                  className="text-5xl font-bold"
                  style={{
                    fontFamily: FONT_HEADING,
                    color: COLORS.slate900,
                  }}
                >
                  $499
                </span>
                <span
                  className="text-base"
                  style={{
                    color: COLORS.slate500,
                    fontFamily: FONT_BODY,
                  }}
                >
                  /month
                </span>
              </div>
              <p
                className="mt-2 text-base"
                style={{
                  color: COLORS.slate500,
                  fontFamily: FONT_BODY,
                }}
              >
                Month-to-month. Cancel anytime. No commitment.
              </p>
            </div>

            <ul className="space-y-3 mb-8">
              {afterPilotIncludes.map(item => (
                <li key={item} className="flex items-start gap-3">
                  <CheckCircle2
                    className="w-5 h-5 shrink-0 mt-0.5"
                    style={{ color: COLORS.slate400 }}
                  />
                  <span
                    className="text-[15px]"
                    style={{
                      color: COLORS.slate600,
                      fontFamily: FONT_BODY,
                    }}
                  >
                    {item}
                  </span>
                </li>
              ))}
            </ul>

            <p
              className="text-sm italic"
              style={{
                color: COLORS.slate500,
                fontFamily: FONT_BODY,
              }}
            >
              After the pilot, you choose how you want to run Aery. Core is self-serve — you run it
              yourself with fast support and SLA.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: FAQ (split layout with sticky heading)
   ═══════════════════════════════════════════════════════════════════ */

const pilotFaqs = [
  {
    q: "What if I don't like the quiz design?",
    a: "You'll review and approve before anything goes live. We'll make revisions until you're happy.",
  },
  {
    q: 'How does the guarantee work exactly?',
    a: "You pay $2,000 upfront. Before we start, we mutually agree on a specific success metric — typically a 30% lift in conversion (for lead magnet replacement) or 1% of bouncing visitors captured (for exit-intent). We measure against a 28-day baseline using your CRM and Aery's analytics. If we miss the target after 30 days, we refund 100% of the pilot fee within 14 business days. Full terms are linked in our Terms of Service.",
  },
  {
    q: "What counts as a 'verified lead'?",
    a: 'A verified lead has a work email (no personal domains), is deduped, filtered for junk/spam and low-quality answers, and is synced to your CRM with quiz answers and a qualification score. We report Aery leads separately from your existing conversions so you can see the net-new impact.',
  },
  {
    q: 'Do I have to commit to $499/mo after the pilot?',
    a: "No. The pilot is standalone. If you want to continue, Core is $499/mo month-to-month. Cancel anytime, no commitment.",
  },
  {
    q: 'What if the pilot works — what happens next?',
    a: "We hand over the quiz and a playbook with templates and a 30/60/90 day plan. You move to Core ($499/mo) — that's self-serve with unlimited quizzes, A/B testing tools, analytics, CRM sync, and support with SLA. You run it yourself. No long-term contract.",
  },
];

function FAQItem({
  faq,
  isOpen,
  onToggle,
}: {
  faq: (typeof pilotFaqs)[0];
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div style={{ borderBottom: `1px solid ${COLORS.slate100}` }}>
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center justify-between w-full py-6 text-left group"
      >
        <span
          className="text-base md:text-lg font-semibold pr-4 transition-colors"
          style={{
            fontFamily: FONT_HEADING,
            color: COLORS.slate900,
          }}
        >
          {faq.q}
        </span>
        <div
          className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-colors duration-200"
          style={{
            backgroundColor: isOpen ? `${COLORS.primary}10` : COLORS.slate100,
          }}
        >
          {isOpen ? (
            <Minus className="w-3.5 h-3.5" style={{ color: COLORS.primary }} />
          ) : (
            <Plus className="w-3.5 h-3.5" style={{ color: COLORS.slate500 }} />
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
              className="pb-6 leading-[1.75] text-base pr-12"
              style={{
                fontFamily: FONT_BODY,
                color: COLORS.slate500,
              }}
            >
              {faq.a}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PilotFAQ() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <section id="faq" className="py-32 md:py-44 bg-white">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 lg:gap-20">
          {/* Left heading -- sticky on desktop */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-32">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{
                  once: true,
                  margin: '-80px' as MarginType,
                }}
              >
                <motion.p
                  variants={fadeUp}
                  custom={0}
                  className="text-[11px] font-semibold tracking-[0.2em] uppercase mb-4"
                  style={{
                    fontFamily: FONT_BODY,
                    color: COLORS.primary,
                  }}
                >
                  FAQ
                </motion.p>
                <motion.h2
                  variants={fadeUp}
                  custom={0.05}
                  className="text-3xl md:text-[2.75rem] font-bold tracking-tight leading-[1.15]"
                  style={{
                    fontFamily: FONT_HEADING,
                    color: COLORS.slate900,
                  }}
                >
                  Questions About
                  <br />
                  the Pilot
                </motion.h2>
                <motion.p
                  variants={fadeUp}
                  custom={0.1}
                  className="mt-5 text-[15px] leading-[1.75]"
                  style={{
                    fontFamily: FONT_BODY,
                    color: COLORS.slate500,
                  }}
                >
                  Everything you need to know about the 30-day pilot program.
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
              className="rounded-xl p-6 md:p-8"
              style={{
                backgroundColor: COLORS.slate50,
                border: `1px solid ${COLORS.slate200}`,
                boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
              }}
            >
              {pilotFaqs.map((faq, i) => (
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
   SECTION: SECURITY & COMPLIANCE (#18)
   ═══════════════════════════════════════════════════════════════════ */

const securityItems = [
  'All data encrypted in transit (TLS 1.2+)',
  'Data processed by Convex (database), Vercel (hosting), and OpenRouter (AI inference)',
  'We do not sell or share your data with third parties',
  'User content deleted within 30 days of account termination',
  'DPA available on request',
];

function SecurityCompliance() {
  return (
    <section className="py-32 md:py-44 relative overflow-hidden bg-white">
      <div className="relative mx-auto max-w-3xl px-6 z-10">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' as MarginType }}
          className="text-center max-w-3xl mx-auto mb-12"
        >
          <motion.p
            variants={fadeUp}
            custom={0}
            className="text-[11px] font-semibold tracking-[0.2em] uppercase mb-4"
            style={{ fontFamily: FONT_BODY, color: COLORS.primary }}
          >
            Security
          </motion.p>
          <motion.h2
            variants={fadeUp}
            custom={0.05}
            className="text-3xl md:text-4xl font-bold tracking-tight mb-5 leading-tight"
            style={{ fontFamily: FONT_HEADING, color: COLORS.slate900 }}
          >
            Built for B2B review
          </motion.h2>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: EASE }}
          className="rounded-2xl p-8 md:p-10"
          style={{
            backgroundColor: COLORS.slate50,
            border: `1px solid ${COLORS.slate200}`,
            boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.03)',
          }}
        >
          <ul className="space-y-4">
            {securityItems.map((item, i) => (
              <motion.li
                key={item}
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 * i, duration: 0.5, ease: EASE }}
                className="flex items-start gap-3"
              >
                <Shield className="w-5 h-5 shrink-0 mt-0.5" style={{ color: COLORS.emerald }} />
                <span
                  className="text-[15px] leading-[1.75]"
                  style={{ fontFamily: FONT_BODY, color: COLORS.slate600 }}
                >
                  {item}
                </span>
              </motion.li>
            ))}
          </ul>
          <div className="mt-6 flex gap-4">
            <a
              href="/privacy"
              className="text-sm font-medium transition-colors"
              style={{ color: COLORS.primary, fontFamily: FONT_BODY }}
            >
              Privacy Policy →
            </a>
            <a
              href="/terms"
              className="text-sm font-medium transition-colors"
              style={{ color: COLORS.primary, fontFamily: FONT_BODY }}
            >
              Terms of Service →
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION: CTA (gradient mesh + particles)
   ═══════════════════════════════════════════════════════════════════ */

function PilotCTA() {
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
            Ready to get started?
          </h2>
          <p
            className="text-base md:text-lg max-w-2xl mx-auto mb-10 leading-[1.75]"
            style={{
              color: 'rgba(255,255,255,0.55)',
              fontFamily: FONT_BODY,
            }}
          >
            Answer 5 quick questions and we'll schedule your free strategy call within 12 hours.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href={FIT_CHECK_QUIZ_URL}
              className="group inline-flex items-center gap-2.5 rounded-lg px-8 py-3.5 text-[15px] font-semibold text-white transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5"
              style={{
                backgroundColor: COLORS.primary,
                boxShadow: `0 4px 20px ${COLORS.primary}40`,
                fontFamily: FONT_BODY,
              }}
            >
              Check If You Qualify
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </a>
          </div>
          <p
            className="mt-8 text-sm"
            style={{
              color: 'rgba(255,255,255,0.35)',
              fontFamily: FONT_BODY,
            }}
          >
            Or email us directly at{' '}
            <a
              href="mailto:hello@tryaery.com"
              className="hover:underline transition-colors"
              style={{ color: COLORS.primaryLight }}
            >
              hello@tryaery.com
            </a>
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
      className="bg-white pt-16 pb-8"
      style={{
        fontFamily: FONT_BODY,
        borderTop: `1px solid ${COLORS.slate100}`,
      }}
    >
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-14">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-5">
              <img src="/aery_logo_text_gradient.svg" alt="Aery" className="h-5" />
            </div>
            <p className="text-sm max-w-xs leading-[1.75]" style={{ color: COLORS.slate500 }}>
              Aery helps B2B SaaS teams turn existing traffic into verified leads with interactive
              assessments.
            </p>
          </div>

          {/* Product */}
          <div>
            <h4
              className="text-xs font-semibold uppercase tracking-wider mb-5"
              style={{
                fontFamily: FONT_HEADING,
                color: COLORS.slate900,
              }}
            >
              Product
            </h4>
            <ul className="space-y-3 text-sm" style={{ color: COLORS.slate500 }}>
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
              className="text-xs font-semibold uppercase tracking-wider mb-5"
              style={{
                fontFamily: FONT_HEADING,
                color: COLORS.slate900,
              }}
            >
              Company
            </h4>
            <ul className="space-y-3 text-sm" style={{ color: COLORS.slate500 }}>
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
              className="text-xs font-semibold uppercase tracking-wider mb-5"
              style={{
                fontFamily: FONT_HEADING,
                color: COLORS.slate900,
              }}
            >
              Legal
            </h4>
            <ul className="space-y-3 text-sm" style={{ color: COLORS.slate500 }}>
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
        <div
          className="pt-8 flex flex-col md:flex-row justify-between items-center gap-4"
          style={{ borderTop: `1px solid ${COLORS.slate100}` }}
        >
          <p className="text-xs" style={{ color: COLORS.slate400 }}>
            &copy; {new Date().getFullYear()} Aery CO. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <a
              href="mailto:hello@tryaery.com"
              className="text-xs hover:text-indigo-600 transition-colors"
              style={{ color: COLORS.slate400 }}
            >
              hello@tryaery.com
            </a>
            <a
              href={FIT_CHECK_QUIZ_URL}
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

export function PilotLanding() {
  return (
    <div
      className="min-h-screen bg-white text-slate-900 antialiased"
      style={{ fontFamily: FONT_BODY }}
    >
      <FontLoader />
      <NoiseOverlay />
      <Navbar />
      <PilotHero />
      <ChoosePilotType />
      <WhatYouGet />
      <PilotHowItWorks />
      <TheGuarantee />
      <AccessRequirements />
      <UXGuardrails />
      <WhoItsFor />
      <PilotPricing />
      <PilotFAQ />
      <SecurityCompliance />
      <PilotCTA />
      <Footer />
    </div>
  );
}
