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
    componentName: 'Cta',
    oneLiner: 'Call-to-action with button(s)',
    description:
      'The Cta prompts a clear next step with button(s). Use at the end of reports to offer low-friction actions (e.g., start trial, book demo, view guide). Keep copy helpful, not salesy. Convert action-oriented links (with words like "Sign up", "Start", "Get started", "Schedule", "Book", "Try", "Join") to <Cta> components. Use <Resources> instead for groupings of informational links. If none apply, then please by default keep as a standard Markdown link..',
    props: {
      label: {
        type: 'string',
        required: true,
        description: 'Primary button text',
      },
      href: {
        type: 'url',
        required: true,
        description: 'Primary button URL',
      },
      secondaryLabel: {
        type: 'string',
        required: false,
        description: 'Secondary button text',
      },
      secondaryHref: {
        type: 'url',
        required: false,
        description: 'Secondary button URL',
        notes: 'Required if secondaryLabel is provided',
      },
      children: {
        type: 'string',
        required: false,
        description: 'Optional brief descriptive text above buttons',
      },
    },
    visual:
      'Primary button (solid fill) with optional secondary button (outline). Optional description text above buttons. Buttons arranged horizontally with gap, flex-wrap enabled.',
    example:
      '<Cta label="Start Free Trial" href="https://app.example.com/signup" secondaryLabel="Schedule Demo" secondaryHref="https://example.com/demo">\n\nReady to improve your lead generation? Start with a 14-day free trial—no credit card required.\n\n</Cta>',
    acceptsChildren: true,
  },
} satisfies BlockModule<typeof CtaProps>;
