import { Button } from '@aery/ui/components/button';
import { motion } from 'motion/react';
import { AERY_LOGO_SRC } from '../assets/aery-logo';
import type { WelcomeScreenLayoutProps } from './welcome-screen-layout.types';

export function WelcomeScreenLayoutSimple({
  config,
  logoUrl,
  businessLogoUrl,
  businessLogoPlacement,
  interactive,
  handleClick,
  displayAeryLogo,
  containerVariants,
  itemVariants,
}: WelcomeScreenLayoutProps) {
  const logoPlacementClass =
    businessLogoPlacement === 'top-right' ? 'justify-end' : 'justify-start';

  return (
    <div className="relative z-10 flex flex-1 flex-col">
      <div className="w-full px-[var(--quiz-space-6)] py-[var(--quiz-space-8)] sm:px-[var(--quiz-space-8)] sm:py-[var(--quiz-space-10)] lg:px-[var(--quiz-space-16)] xl:px-[var(--quiz-space-20)]">
        {businessLogoUrl && (
          <div className={`flex w-full ${logoPlacementClass}`}>
            <img
              src={businessLogoUrl}
              alt="Business logo"
              className="h-8 w-auto object-contain"
              loading="lazy"
            />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-[var(--quiz-space-6)] pb-[var(--quiz-space-12)] text-center sm:px-[var(--quiz-space-8)] lg:px-[var(--quiz-space-16)] xl:px-[var(--quiz-space-20)]">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="flex flex-col gap-[var(--quiz-space-8)] max-w-2xl mx-auto items-center"
        >
          {logoUrl && (
            <motion.div variants={itemVariants} className="mb-[var(--quiz-space-2)]">
              <img
                src={logoUrl}
                alt="Brand logo"
                className="h-12 w-auto object-contain"
                loading="lazy"
              />
            </motion.div>
          )}

          <div className="w-full space-y-[var(--quiz-space-6)] sm:space-y-[var(--quiz-space-8)]">
            <motion.h1
              variants={itemVariants}
              className="text-3xl font-bold tracking-tight sm:text-4xl xl:text-5xl text-foreground"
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

      {displayAeryLogo && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 1 }}
          className="mt-auto flex flex-shrink-0 py-[var(--quiz-space-6)] justify-center px-[var(--quiz-space-6)] sm:px-[var(--quiz-space-8)] lg:px-[var(--quiz-space-16)] xl:px-[var(--quiz-space-20)]"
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
  );
}
