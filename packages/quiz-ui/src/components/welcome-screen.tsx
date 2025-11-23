import type { QuizTheme, WelcomeScreenConfig } from '@aery/types';
import { Button } from '@aery/ui/components/button';
import { motion } from 'motion/react';
import * as React from 'react';
import { AERY_LOGO_SRC } from '../assets/aery-logo';
import { QuizThemeProvider } from './quiz-theme-provider';

export interface WelcomeScreenProps {
  config: WelcomeScreenConfig;
  theme: QuizTheme;
  logoUrl?: string;
  businessLogoUrl?: string;
  businessLogoPlacement?: 'top-left' | 'top-right';
  imageUrl?: string | null;
  onStart?: () => void;
  preview?: boolean;
  displayAeryLogo?: boolean;
  embedded?: boolean;
}

export function WelcomeScreen({
  config,
  theme,
  logoUrl,
  businessLogoUrl,
  businessLogoPlacement,
  imageUrl,
  onStart,
  preview = false,
  displayAeryLogo = false,
  embedded = false,
}: WelcomeScreenProps) {
  const interactive = Boolean(onStart) && !preview;
  const handleClick = React.useCallback(() => {
    if (interactive && onStart) {
      onStart();
    }
  }, [interactive, onStart]);

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: 'spring' as const,
        stiffness: 50,
        damping: 20,
      },
    },
  };

  const imageVariants = {
    hidden: { opacity: 0, scale: 0.95, x: 20 },
    visible: {
      opacity: 1,
      scale: 1,
      x: 0,
      transition: {
        type: 'spring' as const,
        stiffness: 40,
        damping: 20,
        delay: 0.4,
      },
    },
  };

  // Determine layout
  const hasImage = Boolean(imageUrl);
  const layout = config.layout ?? (hasImage ? 'split-image' : 'simple');
  const isSplit = layout === 'split-image' || layout === 'split-color';

  return (
    <QuizThemeProvider theme={theme} className="h-full w-full">
      <div
        className={
          embedded
            ? 'relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-background text-foreground'
            : 'relative flex h-full min-h-screen w-full flex-col overflow-y-auto overflow-x-hidden bg-background text-foreground'
        }
      >
        {/* Background Elements (Global) */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <div
            className="absolute inset-0 opacity-[0.15]"
            style={{
              backgroundImage: `radial-gradient(${theme.textColor} 1px, transparent 1px)`,
              backgroundSize: '32px 32px',
              maskImage: 'linear-gradient(to bottom, black 40%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 40%, transparent 100%)',
            }}
          />
          <motion.div
            className="absolute -top-[20%] -left-[10%] h-[70%] w-[70%] rounded-full bg-primary/5 blur-[100px]"
            animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.3, 0.5], rotate: [0, 10, 0] }}
            transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
          />
          <motion.div
            className="absolute top-[20%] -right-[10%] h-[60%] w-[60%] rounded-full bg-primary/5 blur-[100px]"
            animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3], x: [0, -50, 0] }}
            transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          />
        </div>

        {/* Layout Container */}
        <div
          className={`relative z-10 flex flex-1 ${isSplit ? 'flex-col lg:flex-row' : 'flex-col'}`}
        >
          {/* Left Panel (Content) */}
          <div className={`flex flex-col ${isSplit ? 'w-full lg:w-1/2' : 'w-full h-full'}`}>
            {/* Header */}
            <div className="w-full px-[var(--quiz-space-6)] py-[var(--quiz-space-8)] sm:px-[var(--quiz-space-8)] sm:py-[var(--quiz-space-10)] lg:px-[var(--quiz-space-16)] xl:px-[var(--quiz-space-20)]">
              {businessLogoUrl && (
                <div
                  className={`flex w-full ${businessLogoPlacement === 'top-right' ? 'justify-end' : 'justify-start'}`}
                >
                  <img
                    src={businessLogoUrl}
                    alt="Business logo"
                    className="h-8 w-auto object-contain"
                    loading="lazy"
                  />
                </div>
              )}
            </div>

            {/* Content */}
            <div
              className={`flex flex-1 flex-col justify-center px-[var(--quiz-space-6)] pb-[var(--quiz-space-12)] sm:px-[var(--quiz-space-8)] lg:px-[var(--quiz-space-16)] xl:px-[var(--quiz-space-20)] ${!isSplit ? 'items-center text-center' : ''}`}
            >
              <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className={`flex flex-col gap-8 max-w-2xl ${!isSplit ? 'mx-auto items-center' : ''}`}
              >
                {logoUrl && (
                  <motion.div variants={itemVariants}>
                    <img
                      src={logoUrl}
                      alt="Brand logo"
                      className="h-12 w-auto object-contain"
                      loading="lazy"
                    />
                  </motion.div>
                )}

                <div className="space-y-6">
                  <motion.h1
                    variants={itemVariants}
                    className="text-4xl font-bold tracking-tight sm:text-5xl xl:text-6xl text-foreground"
                    style={{ lineHeight: 1.1 }}
                  >
                    {config.title}
                  </motion.h1>

                  {config.subtitle && (
                    <motion.p
                      variants={itemVariants}
                      className="text-lg text-muted-foreground sm:text-xl leading-relaxed"
                    >
                      {config.subtitle}
                    </motion.p>
                  )}
                </div>

                <motion.div variants={itemVariants} className="pt-4">
                  <Button
                    type="button"
                    size="lg"
                    onClick={interactive ? handleClick : undefined}
                    disabled={!interactive}
                    className="min-w-[200px] h-14 px-8 text-lg font-semibold shadow-lg shadow-primary/20 transition-transform hover:scale-105 active:scale-95"
                  >
                    {config.ctaLabel}
                  </Button>
                </motion.div>
              </motion.div>
            </div>

            {/* Footer (Badge) - Positioned in Left Panel for Split, or Bottom for Simple */}
            {displayAeryLogo && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1, duration: 1 }}
                className="flex flex-shrink-0 py-[var(--quiz-space-8)] justify-center px-[var(--quiz-space-6)] sm:px-[var(--quiz-space-8)] lg:px-[var(--quiz-space-16)] xl:px-[var(--quiz-space-20)]"
              >
                <a
                  href="https://tryaery.com"
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-2 rounded-full border border-border/40 bg-background/50 px-4 py-2 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-background hover:text-foreground"
                >
                  <span>Powered by Aery</span>
                  <img
                    src={AERY_LOGO_SRC}
                    alt="Aery logo"
                    className="h-3.5 w-3.5 opacity-60 transition-opacity group-hover:opacity-100"
                    loading="lazy"
                  />
                </a>
              </motion.div>
            )}
          </div>

          {/* Right Panel (Image or Color) */}
          {isSplit && (
            <motion.div
              variants={imageVariants}
              initial="hidden"
              animate="visible"
              className="relative w-full lg:w-1/2 min-h-[300px] lg:min-h-full order-first lg:order-last overflow-hidden"
            >
              {layout === 'split-image' && imageUrl && (
                <>
                  <img
                    src={imageUrl}
                    alt="Welcome illustration"
                    className="absolute inset-0 h-full w-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-tr from-black/10 to-transparent pointer-events-none" />
                </>
              )}

              {layout === 'split-color' && (
                <div className="absolute inset-0 w-full h-full bg-primary">
                  {/* Subtle gradient overlay for natural look */}
                  <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-black/10 pointer-events-none" />
                  <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent pointer-events-none" />
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </QuizThemeProvider>
  );
}
