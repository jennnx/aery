import { Button } from '@aery/ui/components/button';
import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'cta' as const;

export const CtaProps = z.object({
  label: z.string(),
  href: z.string(),
  secondaryLabel: z.string().optional(),
  secondaryHref: z.string().optional(),
});

export type CtaProps = z.input<typeof CtaProps>;

export const Cta = ({
  label,
  href,
  secondaryLabel,
  secondaryHref,
  children,
}: React.PropsWithChildren<CtaProps>) => {
  return (
    <div className="mt-6 mb-8 cta-block [&_a]:no-underline">
      {children && (
        <div
          className="text-sm mb-4 leading-relaxed"
          style={{ color: 'color-mix(in oklab, var(--foreground) 60%, transparent 40%)' }}
        >
          {children}
        </div>
      )}
      <div className="flex items-center gap-3 flex-wrap">
        <Button asChild size="default" className="h-11">
          <a href={href}>{label}</a>
        </Button>
        {secondaryLabel && secondaryHref && (
          <Button asChild variant="outline" size="default" className="h-11 bg-transparent">
            <a href={secondaryHref}>{secondaryLabel}</a>
          </Button>
        )}
      </div>
    </div>
  );
};

export const CtaModule = {
  name,
  PropSchema: CtaProps,
  Component: Cta,
  acceptsChildren: true,
  manual: {
    name,
    oneLiner: 'Call-to-action with button(s)',
    description:
      'The Cta prompts a clear next step with button(s). Use at the end of reports to offer low-friction actions (e.g., start trial, book demo, view guide). Keep copy helpful, not salesy. Include one primary button and optionally one secondary. The optional children text provides brief context.',
    api: 'label (required): Primary button text. href (required): Primary button URL. secondaryLabel (optional): Secondary button text. secondaryHref (optional): Secondary button URL. children (optional): Brief descriptive text above buttons.',
    visual:
      'Primary button (solid fill, h-11) with optional secondary button (outline variant, transparent bg). Optional description text above buttons (sm size, 60% opacity). Buttons arranged horizontally with gap-3, flex-wrap enabled. Links have underlines removed.',
    example:
      '<Cta label="Start Free Trial" href="https://app.example.com/signup" secondaryLabel="Schedule Demo" secondaryHref="https://example.com/demo">\n\nReady to improve your lead generation? Start with a 14-day free trial—no credit card required.\n\n</Cta>',
  },
} satisfies BlockModule<typeof CtaProps>;
