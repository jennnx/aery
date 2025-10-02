import { siteConfig } from '@/lib/config';
import Link from 'next/link';

export function CTASection() {
  const { ctaSection } = siteConfig;

  return (
    <section
      id="cta"
      className="flex w-full flex-col items-center justify-center"
    >
      <div className="w-full">
        <div className="border-border from-secondary to-secondary/60 relative z-20 w-full overflow-hidden rounded-xl border bg-gradient-to-br p-8 shadow-xl md:p-12">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 text-center">
            <h2 className="text-primary text-2xl font-semibold tracking-tight md:text-4xl">
              {ctaSection.title}
            </h2>
            <Link
              href={ctaSection.button.href}
              className="footer-cta bg-primary text-primary-foreground inline-flex h-10 items-center justify-center rounded-full px-5 text-sm font-semibold shadow-md hover:opacity-90"
            >
              {ctaSection.button.text}
            </Link>
            <span className="text-muted-foreground text-sm">
              {ctaSection.subtext}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
