import { Button } from '@aery/ui/components/button';
import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'cta' as const;

export const CtaProps = z.object({
  text: z.string(),
  href: z.string(),
  secondaryText: z.string().optional(),
  secondaryHref: z.string().optional(),
});

export type CtaProps = z.input<typeof CtaProps>;

export const Cta = ({ text, href, secondaryText, secondaryHref }: CtaProps) => {
  return (
    <div className="mt-6 mb-8 cta-block [&_a]:no-underline">
      <div className="flex items-center gap-3 flex-wrap">
        <Button asChild size="default" className="h-11">
          <a href={href}>{text}</a>
        </Button>
        {secondaryText && secondaryHref && (
          <Button asChild variant="outline" size="default" className="h-11 bg-transparent">
            <a href={secondaryHref}>{secondaryText}</a>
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
  acceptsChildren: false,
  manual: {
    name,
    componentName: 'Cta',
    oneLiner: 'Call-to-action with button(s)',
    description:
      'The Cta prompts a clear next step with button(s). Use at the end of reports to offer low-friction actions (e.g., start trial, book demo, view guide). Keep copy helpful, not salesy. Convert action-oriented links (with words like "Sign up", "Start", "Get started", "Schedule", "Book", "Try", "Join") to <Cta> components. Use <Resources> instead for groupings of informational links. If none apply, then please by default keep as a standard Markdown link.',
    props: {
      text: {
        type: 'string',
        required: true,
        description: 'Primary button text',
      },
      href: {
        type: 'url',
        required: true,
        description: 'Primary button URL',
      },
      secondaryText: {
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
    },
    visual:
      'Primary button (solid fill) with optional secondary button (outline). Optional description text above buttons. Buttons arranged horizontally with gap, flex-wrap enabled.',
    example:
      '{ "component": "cta", "props": { "text": "Start Free Trial", "href": "https://app.example.com/signup", "secondaryText": "Schedule Demo", "secondaryHref": "https://example.com/demo" } }',
    acceptsChildren: false,
  },
} satisfies BlockModule<typeof CtaProps>;
