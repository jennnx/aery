import { AnimatePresence, motion, type Variants } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Heart,
  Minus,
  Plus,
  Shield,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';

/* ─────────────────────────── types ─────────────────────────── */

type PilotData = {
  companyName: string;
  companyUrl: string;
  contactName: string;
  quizSlug: string | null;
  offerType: string;
  mediaType: 'loom' | 'screenshot' | null;
  mediaUrl: string | null;
  mediaStorageId: string | null;
  ctaResponse: 'booked' | 'not_now' | 'no' | null;
};

type Props = {
  pilot: PilotData;
  convexSiteUrl: string;
  slug: string;
};

/* ─────────────────────────── constants ─────────────────────────── */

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

const BOOKING_URL = 'https://tidycal.com/tryaery/aery-30-day-pilot-fit-check';

const OFFER_DESCRIPTIONS: Record<string, string> = {
  'hero-magnet': 'an interactive quiz that captures & qualifies leads right from your homepage',
  'exit-intent': 'an exit-intent quiz that recaptures visitors about to bounce',
  'ad-library': 'a quiz-based lead magnet perfect for your paid ad campaigns',
  'high-intent': 'a high-intent qualification quiz for your most engaged prospects',
};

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
    transition: { staggerChildren: 0.08, delayChildren: 0.15 },
  },
};

const staggerItem: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: EASE },
  },
};

type MarginType = `${number}${'px' | '%'}`;

/* ─────────────────────────── font loader ────────────────────────── */

function FontLoader() {
  return (
    <style
      // biome-ignore lint/security/noDangerouslySetInnerHtml: Required to inject Google Font imports
      dangerouslySetInnerHTML={{
        __html: `@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,200;12..96,300;12..96,400;12..96,500;12..96,600;12..96,700;12..96,800&family=Manrope:wght@200;300;400;500;600;700;800&display=swap');`,
      }}
    />
  );
}

/* ─────────────────────────── noise texture overlay ──────────────── */

function NoiseOverlay({ opacity = 0.025 }: { opacity?: number }) {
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

/* ═══════════════════════════════════════════════════════════════════
   SECTION 1: HERO
   ═══════════════════════════════════════════════════════════════════ */

function HeroSection({ pilot }: { pilot: PilotData }) {
  const offerDesc =
    OFFER_DESCRIPTIONS[pilot.offerType] || 'an AI-powered interactive quiz built for your brand';

  return (
    <section className="relative overflow-hidden pt-20 pb-24 md:pt-32 md:pb-36">
      {/* Background gradient */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(135deg, ${COLORS.slate50} 0%, ${COLORS.white} 40%, ${COLORS.slate50} 100%)`,
        }}
      />
      {/* Decorative orbs */}
      <div
        className="pointer-events-none absolute -top-40 -right-40 h-96 w-96 rounded-full opacity-30"
        style={{ background: `radial-gradient(circle, ${COLORS.primaryLight}20, transparent 70%)` }}
      />
      <div
        className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full opacity-20"
        style={{ background: `radial-gradient(circle, ${COLORS.emerald}20, transparent 70%)` }}
      />

      <div className="relative mx-auto max-w-4xl px-6 text-center">
        {/* Badge */}
        <motion.div
          initial="hidden"
          animate="visible"
          custom={0}
          variants={fadeUp}
          className="mb-8 inline-flex items-center gap-2 rounded-full px-4 py-2"
          style={{
            backgroundColor: `${COLORS.primary}08`,
            border: `1px solid ${COLORS.primary}15`,
          }}
        >
          <Sparkles className="h-3.5 w-3.5" style={{ color: COLORS.primary }} />
          <span
            className="text-xs font-semibold uppercase tracking-widest"
            style={{ fontFamily: FONT_BODY, color: COLORS.primary }}
          >
            Built for {pilot.companyName}
          </span>
        </motion.div>

        {/* Heading */}
        <motion.h1
          initial="hidden"
          animate="visible"
          custom={0.1}
          variants={fadeUp}
          className="mb-6 text-4xl font-bold tracking-tight md:text-6xl lg:text-7xl"
          style={{ fontFamily: FONT_HEADING, color: COLORS.slate900, lineHeight: 1.08 }}
        >
          We built this
          <br />
          <span style={{ color: COLORS.primary }}>for you</span>
        </motion.h1>

        {/* Subheading */}
        <motion.p
          initial="hidden"
          animate="visible"
          custom={0.2}
          variants={fadeUp}
          className="mx-auto max-w-2xl text-lg leading-relaxed md:text-xl"
          style={{ fontFamily: FONT_BODY, color: COLORS.slate500 }}
        >
          {pilot.contactName}, here's {offerDesc} — ready to go live on{' '}
          <a
            href={pilot.companyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-1 underline-offset-4 transition-colors hover:text-slate-700"
          >
            {new URL(pilot.companyUrl).hostname}
          </a>
          .
        </motion.p>

        {/* Scroll indicator */}
        <motion.div
          initial="hidden"
          animate="visible"
          custom={0.4}
          variants={fadeUp}
          className="mt-14"
        >
          <motion.div
            animate={{ y: [0, 6, 0] }}
            transition={{ duration: 2, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' }}
          >
            <ChevronDown className="mx-auto h-5 w-5" style={{ color: COLORS.slate300 }} />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION 2: LIVE QUIZ EMBED
   ═══════════════════════════════════════════════════════════════════ */

function QuizSection({ pilot }: { pilot: PilotData }) {
  // Load the embed script dynamically — React JSX <script> tags aren't executed by the browser
  useEffect(() => {
    if (!pilot.quizSlug) return;
    const existing = document.querySelector('script[src="https://cdn.tryaery.com/embed/v1.js"]');
    if (existing) return;

    const script = document.createElement('script');
    script.src = 'https://cdn.tryaery.com/embed/v1.js';
    script.async = true;
    document.body.appendChild(script);
  }, [pilot.quizSlug]);

  if (!pilot.quizSlug) return null;

  return (
    <section className="relative py-20 md:py-28" style={{ backgroundColor: COLORS.white }}>
      <div className="mx-auto max-w-4xl px-6">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' as MarginType }}
        >
          <motion.div variants={fadeUp} custom={0} className="mb-10 text-center">
            <h2
              className="mb-3 text-2xl font-bold md:text-3xl"
              style={{ fontFamily: FONT_HEADING, color: COLORS.slate900 }}
            >
              Try it live
            </h2>
            <p className="text-base" style={{ fontFamily: FONT_BODY, color: COLORS.slate500 }}>
              This is the actual quiz your visitors would take. Go ahead — give it a spin.
            </p>
          </motion.div>

          <motion.div
            variants={fadeUp}
            custom={0.15}
            className="overflow-hidden rounded-2xl shadow-xl"
            style={{
              border: `1px solid ${COLORS.slate200}`,
              boxShadow: `0 25px 50px -12px rgba(0,0,0,0.08), 0 0 0 1px ${COLORS.slate100}`,
            }}
          >
            <div
              className="aery-embed"
              data-aery-slug={pilot.quizSlug}
              style={{ height: '700px' }}
            />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION 3: SITE MOCK (conditional)
   ═══════════════════════════════════════════════════════════════════ */

function SiteMockSection({ pilot }: { pilot: PilotData }) {
  if (!pilot.mediaType || (!pilot.mediaUrl && !pilot.mediaStorageId)) return null;

  const isLoom = pilot.mediaType === 'loom' && pilot.mediaUrl;

  // Extract Loom share ID from URL
  const getLoomEmbedUrl = (url: string) => {
    const match = url.match(/loom\.com\/share\/([a-zA-Z0-9]+)/);
    if (match) return `https://www.loom.com/embed/${match[1]}`;
    return url;
  };

  return (
    <section className="py-20 md:py-28" style={{ backgroundColor: COLORS.slate50 }}>
      <div className="mx-auto max-w-5xl px-6">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' as MarginType }}
        >
          <motion.div variants={fadeUp} custom={0} className="mb-10 text-center">
            <h2
              className="mb-3 text-2xl font-bold md:text-3xl"
              style={{ fontFamily: FONT_HEADING, color: COLORS.slate900 }}
            >
              How it looks on your site
            </h2>
            <p className="text-base" style={{ fontFamily: FONT_BODY, color: COLORS.slate500 }}>
              Here's a preview of how the quiz would appear on {pilot.companyName}'s website.
            </p>
          </motion.div>

          <motion.div
            variants={fadeUp}
            custom={0.15}
            className="overflow-hidden rounded-2xl"
            style={{
              border: `1px solid ${COLORS.slate200}`,
              boxShadow: `0 25px 50px -12px rgba(0,0,0,0.06)`,
            }}
          >
            {isLoom ? (
              <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
                <iframe
                  src={getLoomEmbedUrl(pilot.mediaUrl ?? '')}
                  title={`${pilot.companyName} site mock`}
                  className="absolute inset-0 h-full w-full"
                  allow="autoplay; fullscreen"
                  allowFullScreen
                  style={{ border: 'none' }}
                />
              </div>
            ) : pilot.mediaUrl ? (
              <img
                src={pilot.mediaUrl}
                alt={`${pilot.companyName} site mockup`}
                className="w-full"
              />
            ) : null}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION 4: CTA
   ═══════════════════════════════════════════════════════════════════ */

function CTASection({
  pilot,
  slug,
  convexSiteUrl,
}: {
  pilot: PilotData;
  slug: string;
  convexSiteUrl: string;
}) {
  const [ctaState, setCtaState] = useState<PilotData['ctaResponse']>(pilot.ctaResponse);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const recordResponse = async (response: 'booked' | 'not_now' | 'no') => {
    setIsSubmitting(true);
    setCtaState(response);

    try {
      await fetch(`${convexSiteUrl}/pilot/cta`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, response }),
      });
    } catch {
      // Optimistic — already set state
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBook = () => {
    recordResponse('booked');
    window.open(BOOKING_URL, '_blank');
  };

  // Already responded
  if (ctaState) {
    const messages: Record<string, string> = {
      booked: `Thanks, ${pilot.contactName}! We'll see you on the call.`,
      not_now: "No worries! We'll circle back when the timing's better.",
      no: 'Understood — thanks for taking a look.',
    };

    return (
      <section className="py-24 md:py-32" style={{ backgroundColor: COLORS.white }}>
        <div className="mx-auto max-w-2xl px-6 text-center">
          <motion.div initial="hidden" animate="visible" variants={fadeUp} custom={0}>
            <div
              className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full"
              style={{ backgroundColor: `${COLORS.emerald}12` }}
            >
              <CheckCircle2 className="h-8 w-8" style={{ color: COLORS.emerald }} />
            </div>
            <p
              className="text-xl font-semibold md:text-2xl"
              style={{ fontFamily: FONT_HEADING, color: COLORS.slate900 }}
            >
              {messages[ctaState]}
            </p>
          </motion.div>
        </div>
      </section>
    );
  }

  return (
    <section
      className="relative py-24 md:py-32 overflow-hidden"
      style={{
        background: `linear-gradient(135deg, ${COLORS.slate900} 0%, ${COLORS.slate800} 100%)`,
      }}
    >
      {/* Decorative elements */}
      <div
        className="pointer-events-none absolute -top-32 -right-32 h-80 w-80 rounded-full opacity-10"
        style={{ background: `radial-gradient(circle, ${COLORS.primaryLight}, transparent 70%)` }}
      />

      <div className="relative mx-auto max-w-2xl px-6 text-center">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-40px' as MarginType }}
        >
          <motion.h2
            variants={fadeUp}
            custom={0}
            className="mb-4 text-3xl font-bold md:text-4xl"
            style={{ fontFamily: FONT_HEADING, color: COLORS.white }}
          >
            Ready to get started?
          </motion.h2>
          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="mb-10 text-lg"
            style={{ fontFamily: FONT_BODY, color: COLORS.slate400 }}
          >
            Let's get this live on {pilot.companyName}'s site. Book a 15-minute intro call and we'll
            handle the rest.
          </motion.p>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center"
          >
            <motion.button
              type="button"
              variants={staggerItem}
              onClick={handleBook}
              disabled={isSubmitting}
              className="group inline-flex items-center gap-2.5 rounded-xl px-8 py-4 text-base font-semibold text-white transition-all duration-200 hover:shadow-xl hover:-translate-y-0.5 disabled:opacity-50"
              style={{
                fontFamily: FONT_BODY,
                backgroundColor: COLORS.primary,
                boxShadow: `0 4px 20px ${COLORS.primary}40`,
              }}
            >
              <Calendar className="h-4.5 w-4.5" />
              Book an Intro Call
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </motion.button>

            <motion.button
              type="button"
              variants={staggerItem}
              onClick={() => recordResponse('not_now')}
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl px-6 py-4 text-sm font-medium transition-all duration-200 hover:bg-white/10 disabled:opacity-50"
              style={{
                fontFamily: FONT_BODY,
                color: COLORS.slate300,
                border: `1px solid ${COLORS.slate700}`,
              }}
            >
              Not Right Now
            </motion.button>

            <motion.button
              type="button"
              variants={staggerItem}
              onClick={() => recordResponse('no')}
              disabled={isSubmitting}
              className="text-sm font-medium transition-colors duration-200 hover:text-slate-300 disabled:opacity-50"
              style={{ fontFamily: FONT_BODY, color: COLORS.slate500 }}
            >
              No Thanks
            </motion.button>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION 5: PILOT INFO / FAQ / GUARANTEE
   ═══════════════════════════════════════════════════════════════════ */

const PILOT_BENEFITS = [
  {
    icon: Zap,
    title: 'Done-for-You Setup',
    desc: 'We handle everything — quiz design, copy, branding, and embedding. You just approve.',
  },
  {
    icon: TrendingUp,
    title: 'AI-Powered Personalization',
    desc: 'Every quiz taker gets a unique, personalized result powered by AI — far beyond static content.',
  },
  {
    icon: Shield,
    title: 'CRM Integration',
    desc: 'Leads flow directly into your CRM (HubSpot, Salesforce, Pipedrive) with qualification scores.',
  },
  {
    icon: Heart,
    title: 'Full Analytics',
    desc: 'Real-time dashboard with completion rates, lead scoring, and conversion attribution.',
  },
];

const PILOT_FAQS = [
  {
    q: 'How much does the pilot cost?',
    a: "The 30-day pilot is designed to prove ROI before any major commitment. We'll discuss pricing on the intro call based on your specific needs and volume.",
  },
  {
    q: 'How long does setup take?',
    a: 'Most pilots go live within 48 hours of kickoff. We do the heavy lifting — you just review and approve the quiz content.',
  },
  {
    q: "What if it doesn't perform?",
    a: "We stand behind our work. If the pilot doesn't deliver measurable results within 30 days, we'll work with you until it does or part ways — no hard feelings.",
  },
  {
    q: 'Do I need to change anything on my site?',
    a: 'Minimal changes. We provide a simple embed snippet (one line of code) or a hosted link. No redesigns, no dev sprints.',
  },
  {
    q: 'What data do you collect?',
    a: "Only what quiz takers voluntarily provide (email, name, answers). All data is yours — stored securely and synced to your CRM. We're fully GDPR/CCPA compliant.",
  },
];

function FAQItem({
  faq,
  isOpen,
  onToggle,
}: {
  faq: (typeof PILOT_FAQS)[0];
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div style={{ borderBottom: `1px solid ${COLORS.slate100}` }}>
      <button
        type="button"
        onClick={onToggle}
        className="group flex w-full items-center justify-between py-5 text-left"
      >
        <span
          className="pr-4 text-base font-semibold transition-colors"
          style={{ fontFamily: FONT_HEADING, color: COLORS.slate900 }}
        >
          {faq.q}
        </span>
        <div
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors duration-200"
          style={{ backgroundColor: isOpen ? `${COLORS.primary}10` : COLORS.slate100 }}
        >
          {isOpen ? (
            <Minus className="h-3.5 w-3.5" style={{ color: COLORS.primary }} />
          ) : (
            <Plus className="h-3.5 w-3.5" style={{ color: COLORS.slate500 }} />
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
              className="pb-5 pr-12 text-base leading-relaxed"
              style={{ fontFamily: FONT_BODY, color: COLORS.slate500 }}
            >
              {faq.a}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PilotInfoSection({ pilot }: { pilot: PilotData }) {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <section className="py-24 md:py-32" style={{ backgroundColor: COLORS.white }}>
      <div className="mx-auto max-w-6xl px-6">
        {/* Benefits grid */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' as MarginType }}
          className="mb-24"
        >
          <motion.div variants={fadeUp} custom={0} className="mb-14 text-center">
            <h2
              className="mb-3 text-2xl font-bold md:text-3xl"
              style={{ fontFamily: FONT_HEADING, color: COLORS.slate900 }}
            >
              What's included in {pilot.companyName}'s pilot
            </h2>
            <p className="text-base" style={{ fontFamily: FONT_BODY, color: COLORS.slate500 }}>
              Everything you need to turn traffic into qualified leads.
            </p>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 gap-6 sm:grid-cols-2"
          >
            {PILOT_BENEFITS.map(benefit => (
              <motion.div
                key={benefit.title}
                variants={staggerItem}
                className="rounded-2xl p-7 transition-shadow duration-300 hover:shadow-md"
                style={{
                  backgroundColor: COLORS.slate50,
                  border: `1px solid ${COLORS.slate100}`,
                }}
              >
                <div
                  className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${COLORS.primary}08` }}
                >
                  <benefit.icon className="h-5 w-5" style={{ color: COLORS.primary }} />
                </div>
                <h3
                  className="mb-2 text-lg font-semibold"
                  style={{ fontFamily: FONT_HEADING, color: COLORS.slate900 }}
                >
                  {benefit.title}
                </h3>
                <p
                  className="text-sm leading-relaxed"
                  style={{ fontFamily: FONT_BODY, color: COLORS.slate500 }}
                >
                  {benefit.desc}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>

        {/* Guarantee banner */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' as MarginType }}
          className="mb-24"
        >
          <motion.div
            variants={fadeUp}
            custom={0}
            className="relative overflow-hidden rounded-2xl p-8 md:p-12"
            style={{
              background: `linear-gradient(135deg, ${COLORS.emerald}08, ${COLORS.emerald}03)`,
              border: `1px solid ${COLORS.emerald}20`,
            }}
          >
            <div className="flex items-start gap-5">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: `${COLORS.emerald}12` }}
              >
                <Shield className="h-6 w-6" style={{ color: COLORS.emerald }} />
              </div>
              <div>
                <h3
                  className="mb-2 text-xl font-bold"
                  style={{ fontFamily: FONT_HEADING, color: COLORS.slate900 }}
                >
                  Our Guarantee
                </h3>
                <p
                  className="text-base leading-relaxed"
                  style={{ fontFamily: FONT_BODY, color: COLORS.slate600 }}
                >
                  If the pilot doesn't deliver measurable results within 30 days, we'll keep working
                  with you until it does — or part ways with zero obligation. We believe in the
                  product enough to put our time on the line.
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* FAQ */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' as MarginType }}
        >
          <motion.div variants={fadeUp} custom={0} className="mb-10 text-center">
            <h2
              className="mb-3 text-2xl font-bold md:text-3xl"
              style={{ fontFamily: FONT_HEADING, color: COLORS.slate900 }}
            >
              Frequently asked questions
            </h2>
          </motion.div>

          <motion.div variants={fadeUp} custom={0.1} className="mx-auto max-w-2xl">
            {PILOT_FAQS.map((faq, idx) => (
              <FAQItem
                key={faq.q}
                faq={faq}
                isOpen={openIdx === idx}
                onToggle={() => setOpenIdx(openIdx === idx ? null : idx)}
              />
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   FOOTER
   ═══════════════════════════════════════════════════════════════════ */

function Footer() {
  return (
    <footer
      className="py-10"
      style={{
        backgroundColor: COLORS.slate50,
        borderTop: `1px solid ${COLORS.slate100}`,
      }}
    >
      <div className="mx-auto max-w-6xl px-6 text-center">
        <a href="https://tryaery.com" className="inline-block">
          <img src="/aery_logo_text_gradient.svg" alt="Aery" className="mx-auto h-5 opacity-50" />
        </a>
        <p className="mt-3 text-xs" style={{ fontFamily: FONT_BODY, color: COLORS.slate400 }}>
          AI-powered lead generation quizzes
        </p>
      </div>
    </footer>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════════ */

export default function ClientPilotPage({ pilot, convexSiteUrl, slug }: Props) {
  return (
    <div className="min-h-screen" style={{ fontFamily: FONT_BODY }}>
      <FontLoader />
      <NoiseOverlay />

      <HeroSection pilot={pilot} />
      <QuizSection pilot={pilot} />
      <SiteMockSection pilot={pilot} />
      <CTASection pilot={pilot} slug={slug} convexSiteUrl={convexSiteUrl} />
      <PilotInfoSection pilot={pilot} />
      <Footer />
    </div>
  );
}
