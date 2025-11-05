import React from 'react';
import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'pros-cons' as const;

export const ProsConsProps = z.object({
  title: z.string().optional(),
});

export type ProsConsProps = z.input<typeof ProsConsProps>;

export const ProsCons = ({ title, children }: React.PropsWithChildren<ProsConsProps>) => {
  const slots = React.Children.toArray(children);
  const pros = slots[0] ?? null;
  const cons = slots[1] ?? null;

  return (
    <div
      className="my-8 rounded-xl border p-6 shadow-sm bg-background"
      style={{
        borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
      }}
    >
      {title && <h3 className="text-lg font-semibold mb-5">{title}</h3>}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div
          className="rounded-lg p-4"
          style={{ background: 'color-mix(in oklab, var(--foreground) 5%, var(--background) 95%)' }}
        >
          <div className="text-sm font-semibold mb-2">Pros</div>
          <div
            className="text-sm [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_li]:leading-relaxed"
            style={{ color: 'color-mix(in oklab, var(--foreground) 90%, transparent 10%)' }}
          >
            {pros}
          </div>
        </div>
        <div
          className="rounded-lg p-4"
          style={{ background: 'color-mix(in oklab, var(--foreground) 5%, var(--background) 95%)' }}
        >
          <div className="text-sm font-semibold mb-2">Cons</div>
          <div
            className="text-sm [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_li]:leading-relaxed"
            style={{ color: 'color-mix(in oklab, var(--foreground) 90%, transparent 10%)' }}
          >
            {cons}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ProsConsModule = {
  name,
  PropSchema: ProsConsProps,
  Component: ProsCons,
  acceptsChildren: true,
  manual: {
    name,
    componentName: 'ProsCons',
    oneLiner: 'Side-by-side pros and cons',
    description:
      'The ProsCons block presents balanced tradeoffs in a two-column layout. Use it to help readers evaluate options by surfacing both benefits and drawbacks. Keep each list to 3-5 concise bullets for scannability.',
    props: {
      title: {
        type: 'string',
        required: false,
        description: 'Optional heading above the columns',
      },
      children: {
        type: 'string',
        required: true,
        description: 'Two markdown lists—first for Pros, second for Cons',
        notes: 'MUST have exactly two child elements (typically markdown bullet lists)',
      },
    },
    visual:
      'Rounded card with light background and border. Optional title at top. Two-column grid (stacks on mobile, side-by-side on md+). Each column has light background panel with "Pros"/"Cons" label and bulleted content.',
    example:
      '<ProsCons title="Email Marketing Platform Tradeoffs">\n\n- Easy drag-and-drop builder\n- Strong deliverability rates\n- Excellent automation workflows\n- Generous free tier for startups\n\n- Limited A/B testing on basic plan\n- Learning curve for advanced features\n- No built-in SMS capabilities\n\n</ProsCons>',
    acceptsChildren: true,
  },
} satisfies BlockModule<typeof ProsConsProps>;
