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
      className="my-8 rounded-xl border p-6 shadow-sm"
      style={{
        borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
        background: 'color-mix(in oklab, var(--background) 98%, black 2%)',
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
    oneLiner: 'Side-by-side pros and cons',
    description:
      'The ProsCons block presents balanced tradeoffs in a two-column layout. Use it to help readers evaluate options by surfacing both benefits and drawbacks. Perfect for comparing a solution, tool, or approach. Keep each list to 3-5 concise bullets for scannability.',
    api: 'title (optional): Heading above the columns. children (required): Expects exactly two child elements—first is the Pros content, second is Cons. Typically markdown lists.',
    visual:
      'Rounded card (rounded-xl) with light background and border. Optional title at top (lg semibold, mb-5). Two-column grid (stacks on mobile, side-by-side on md+) with gap-6. Each column has rounded light background panel (5% foreground mix), "Pros"/"Cons" label (sm semibold), and bulleted content (sm text, 90% opacity, disc markers).',
    example:
      '<ProsCons title="Email Marketing Platform Tradeoffs">\n\n- Easy drag-and-drop builder\n- Strong deliverability rates\n- Excellent automation workflows\n- Generous free tier for startups\n\n- Limited A/B testing on basic plan\n- Learning curve for advanced features\n- No built-in SMS capabilities\n\n</ProsCons>',
  },
} satisfies BlockModule<typeof ProsConsProps>;
