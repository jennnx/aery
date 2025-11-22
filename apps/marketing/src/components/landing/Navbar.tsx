import { motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-in-out',
        isScrolled
          ? 'bg-white/70 backdrop-blur-xl border-b border-white/20 shadow-sm py-4 supports-[backdrop-filter]:bg-white/60'
          : 'bg-transparent py-6'
      )}
    >
      <div className="container mx-auto px-6 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2">
          <img src="/aery_logo_text_gradient.svg" alt="Aery" className="h-6" />
        </a>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-8">
          <a
            href="/#features"
            className="text-sm font-medium text-slate-600 hover:text-primary transition-colors"
          >
            Features
          </a>
          <a
            href="https://quiz.tryaery.com/q/quiz-impact-calculator"
            className="text-sm font-medium text-slate-600 hover:text-primary transition-colors"
          >
            Live Demo
          </a>
          <a
            href="/#pricing"
            className="text-sm font-medium text-slate-600 hover:text-primary transition-colors"
          >
            Pricing
          </a>
          <Button size="sm" variant="shiny" className="rounded-full px-6 font-semibold" asChild>
            <a href="https://gifted-cherry-14.authkit.app/sign-up">Start for free</a>
          </Button>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          className="md:hidden text-slate-700"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-full left-0 right-0 bg-white/90 backdrop-blur-xl border-b border-gray-200 shadow-lg p-6 md:hidden flex flex-col gap-4"
        >
          {/* biome-ignore lint/a11y/useValidAnchor: These anchors provide navigation and close the menu */}
          <a
            href="/#features"
            className="text-base font-medium text-slate-600"
            onClick={() => setMobileMenuOpen(false)}
          >
            Features
          </a>
          {/* biome-ignore lint/a11y/useValidAnchor: These anchors provide navigation and close the menu */}
          <a
            href="/#demo-quiz"
            className="text-base font-medium text-slate-600"
            onClick={() => setMobileMenuOpen(false)}
          >
            Demo Quiz
          </a>
          {/* biome-ignore lint/a11y/useValidAnchor: These anchors provide navigation and close the menu */}
          <a
            href="/#pricing"
            className="text-base font-medium text-slate-600"
            onClick={() => setMobileMenuOpen(false)}
          >
            Pricing
          </a>
          <Button className="w-full" variant="shiny" asChild>
            <a href="https://gifted-cherry-14.authkit.app/sign-up">Start for free</a>
          </Button>
        </motion.div>
      )}
    </nav>
  );
}
