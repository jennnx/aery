import { HeroVideoSection } from '@/components/sections/hero-video-section';
import { siteConfig } from '@/lib/config';
import Link from 'next/link';
import { Button } from '@aery/ui/components/button';

export function HeroSection() {
  const { hero } = siteConfig;

  return (
    <section id="hero" className="relative w-full">
      <div className="relative flex w-full flex-col items-center px-6">
        <div className="absolute inset-0">
          <div className="absolute inset-0 -z-10 h-[600px] w-full rounded-b-xl [background:radial-gradient(125%_125%_at_50%_10%,var(--background)_40%,var(--secondary)_100%)] md:h-[800px]"></div>
        </div>
        <div className="relative z-10 mx-auto flex h-full w-full max-w-3xl flex-col items-center justify-center gap-10 pt-32">
          <p className="border-border bg-accent flex h-8 items-center gap-2 rounded-full border px-3 text-sm">
            {hero.badgeIcon}
            {hero.badge}
          </p>
          <div className="flex flex-col items-center justify-center gap-5">
            <h1 className="text-primary text-center text-3xl font-medium tracking-tighter text-balance md:text-4xl lg:text-5xl xl:text-6xl">
              {hero.title}
            </h1>
            <p className="text-muted-foreground text-center text-base leading-relaxed font-medium tracking-tight text-balance md:text-lg">
              {hero.description}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button variant="default" size="lg" asChild>
              <Link href={hero.cta.primary.href} className="hero-cta">
                {hero.cta.primary.text}
              </Link>
            </Button>
            <p className="text-muted-foreground text-xs md:text-sm">
              Prefer email? hello@tryaery.com
            </p>
          </div>
        </div>
      </div>
      <HeroVideoSection />
    </section>
  );
}
