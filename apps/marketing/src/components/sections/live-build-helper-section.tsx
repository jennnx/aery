import { Button } from '@aery/ui/components/button.tsx';
import Link from 'next/link';

import { siteConfig } from '@/lib/config';

export function LiveBuildHelperSection() {
  const { liveBuildCta } = siteConfig;

  return (
    <section className="w-full border-y py-16">
      <div className="container px-4">
        <div className="bg-muted/40 mx-auto flex w-full max-w-3xl flex-col items-center gap-4 rounded-3xl border p-10 text-center dark:bg-white/[0.04]">
          <span className="text-muted-foreground text-xs font-semibold tracking-[0.2em] uppercase">
            Prefer a walkthrough?
          </span>
          <h3 className="text-primary text-2xl font-semibold tracking-tight">
            Want a guided tour instead?
          </h3>
          <p className="text-muted-foreground text-sm md:text-base">
            Book a live build and we’ll co-create your first quiz with you.
          </p>
          <Button variant="outline" size="lg" asChild={true}>
            <Link href={liveBuildCta.href}>{liveBuildCta.text}</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
