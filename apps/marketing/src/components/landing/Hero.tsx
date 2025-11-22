import { motion } from 'framer-motion';
import { ArrowRight, Calendar, Play, Sparkles, User, Zap } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { DashboardMockup } from './DashboardMockup';
import { FloatingHeroCard } from './FloatingHeroCard';
import { MobileQuizMockup } from './MobileQuizMockup';

export function Hero() {
  return (
    <section className="relative pt-32 pb-20 md:pt-48 md:pb-40 overflow-hidden">
      {/* Background Decoration */}
      <div className="absolute inset-0 -z-10 pointer-events-none">
        {/* Dot Pattern Background */}
        <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] bg-size-[16px_16px] mask-[radial-gradient(ellipse_at_center,black_60%,transparent_100%)] opacity-50" />

        {/* Simple Linear Gradient Accent */}
        <div className="absolute inset-0 bg-linear-to-b from-transparent via-accent-emerald/20 to-accent-emerald/30" />
        <div className="absolute bottom-0 left-0 right-0 h-[500px] bg-linear-to-b from-transparent to-accent-emerald/40" />
      </div>

      <div className="container mx-auto px-6 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Badge
            variant="default"
            className="mb-8 px-4 py-1.5 text-sm font-medium bg-white/80 backdrop-blur-md border border-slate-200/60 shadow-sm text-slate-600 hover:bg-white transition-colors ring-1 ring-slate-200/50 whitespace-normal h-auto text-left"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-500 mr-2 fill-emerald-500/10 shrink-0" />
            <span className="md:hidden">AI quizzes in 90 seconds</span>
            <span className="hidden md:inline">New: Generate quizzes from URL in 90s</span>
          </Badge>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight text-slate-900 max-w-4xl mb-8 leading-[1.1]"
        >
          Turn Traffic into <br />
          <span className="text-primary">Qualified Demos</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-lg md:text-xl text-slate-600 max-w-2xl mb-12 leading-relaxed"
        >
          Replace low-converting static forms with AI-powered quizzes that capture, qualify, and
          convert leads automatically.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center gap-5 w-full sm:w-auto"
        >
          <Button
            size="lg"
            variant="shiny"
            className="w-full sm:w-auto rounded-full px-8 h-12 font-semibold tracking-wide shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all duration-300"
            asChild
          >
            <a href="https://gifted-cherry-14.authkit.app/sign-up">
              Start for free
              <ArrowRight className="ml-2 w-4 h-4" />
            </a>
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="w-full sm:w-auto h-12 px-8 rounded-full text-base font-medium bg-white/60 backdrop-blur-md border-slate-200 hover:bg-white/90 transition-all text-slate-700 hover:shadow-md hover:-translate-y-0.5 hover:border-slate-300"
            onClick={() =>
              document.getElementById('demo-quiz')?.scrollIntoView({ behavior: 'smooth' })
            }
          >
            <Play className="mr-2 w-4 h-4 fill-current" />
            Try a sample quiz
          </Button>
        </motion.div>

        {/* Hero Image / Dashboard Mockup */}
        <motion.div
          initial={{ opacity: 0, y: 40, rotateX: 0 }}
          animate={{ opacity: 1, y: 0 }}
          whileInView={{
            rotateX: 0, // Default (Mobile)
          }}
          // We'll use a separate variant for desktop if needed, or just keep it simple.
          // Actually, let's just use the `animate` prop with a media query check if we were in a component,
          // but here let's just rely on the fact that we want it FLAT on mobile.
          // The previous code had `rotateX: 10` in initial/animate which caused the tilt.
          // We will REMOVE the tilt entirely for now to ensure mobile is perfect, as requested.
          // If we want it back on desktop, we can add it back later with a hook.
          // For now, "As you can see, it's a mess" implies we should prioritize safety.
          // Let's just keep it flat.
          transition={{ duration: 0.8, delay: 0.4, type: 'spring', bounce: 0.2 }}
          className="mt-16 md:mt-24 w-full max-w-6xl relative z-10"
        >
          {/* Floating Cards - Hidden on Mobile */}
          <div className="hidden lg:block">
            <FloatingHeroCard
              className="top-0 -left-4 lg:top-8 lg:-left-24 -rotate-6"
              initial={{ opacity: 0, x: -20, rotate: -10 }}
              animate={{ opacity: 1, x: 0, rotate: -6 }}
              transition={{ delay: 1.2, duration: 0.6, type: 'spring' }}
              icon={<User className="w-5 h-5 text-blue-500" />}
              title="New Lead"
              subtitle="jdale@acme.co"
              extra={
                <div className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                  98
                </div>
              }
            />

            <FloatingHeroCard
              className="top-8 -right-4 lg:-right-20 rotate-3"
              initial={{ opacity: 0, x: 20, rotate: 10 }}
              animate={{ opacity: 1, x: 0, rotate: 3 }}
              transition={{ delay: 1.4, duration: 0.6, type: 'spring' }}
              icon={<Zap className="w-5 h-5 text-amber-500" />}
              title="Quiz Ready"
              subtitle="Generated in 24s"
            />

            <FloatingHeroCard
              className="bottom-8 -right-4 lg:-right-16 -rotate-2"
              initial={{ opacity: 0, y: 20, rotate: 5 }}
              animate={{ opacity: 1, y: 0, rotate: -2 }}
              transition={{ delay: 1.6, duration: 0.6, type: 'spring' }}
              icon={<Calendar className="w-5 h-5 text-emerald-500" />}
              title="Meeting Booked"
              subtitle="High Intent Lead"
            />
          </div>

          {/* Browser Frame Container */}
          <div className="relative rounded-xl border border-slate-200/80 bg-white/50 backdrop-blur-xl shadow-[0_0_0_1px_rgba(0,0,0,0.05),0_20px_50px_-10px_rgba(0,0,0,0.1)] overflow-hidden transform preserve-3d">
            {/* Desktop Traffic Lights (Browser Controls) */}
            <div className="hidden md:flex absolute top-0 left-0 right-0 h-8 bg-white/80 backdrop-blur-sm border-b border-slate-100 rounded-t-lg items-center px-4 gap-2 z-20">
              <div className="w-3 h-3 rounded-full bg-red-400/80 border border-red-500/20" />
              <div className="w-3 h-3 rounded-full bg-amber-400/80 border border-amber-500/20" />
              <div className="w-3 h-3 rounded-full bg-emerald-400/80 border border-emerald-500/20" />
              {/* Address Bar Mockup */}
              <div className="absolute left-1/2 -translate-x-1/2 w-64 h-5 bg-slate-100/50 rounded-md flex items-center justify-center text-[10px] text-slate-400 font-medium">
                app.tryaery.com
              </div>
            </div>

            {/* Mobile View */}
            <div className="md:hidden bg-white">
              <MobileQuizMockup />
            </div>

            {/* Desktop View */}
            <div className="hidden md:block mt-8 aspect-video bg-white border-t border-slate-100 relative group">
              <DashboardMockup />
            </div>
          </div>

          {/* Glow under the main image */}
          <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 w-[90%] h-32 bg-primary/10 blur-[100px] -z-10 rounded-full" />
        </motion.div>

        {/* Logo Cloud */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          className="mt-32 w-full pt-10"
        >
          <p className="text-center text-sm font-medium text-slate-400 uppercase tracking-widest mb-10">
            Integrates seamlessly with your workflow
          </p>
          <div className="grid grid-cols-3 md:flex md:flex-wrap justify-center items-center gap-8 md:gap-12 opacity-60 grayscale hover:grayscale-0 transition-all duration-700">
            <img
              src="/hubspot.svg"
              alt="HubSpot"
              className="h-6 md:h-10 hover:scale-105 transition-transform mx-auto"
            />
            <img
              src="/pipedrive.svg"
              alt="Pipedrive"
              className="h-6 md:h-10 hover:scale-105 transition-transform mx-auto"
            />
            <img
              src="/openai_full.svg"
              alt="OpenAI"
              className="h-5 md:h-8 hover:scale-105 transition-transform mx-auto"
            />
            <img
              src="/claude_full.svg"
              alt="Anthropic"
              className="h-5 md:h-8 hover:scale-105 transition-transform mx-auto"
            />
            <img
              src="/gemini_full.svg"
              alt="Google Gemini"
              className="h-5 md:h-8 hover:scale-105 transition-transform mx-auto"
            />
            <img
              src="/grok_full.svg"
              alt="Grok"
              className="h-5 md:h-10 hover:scale-105 transition-transform mx-auto"
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
