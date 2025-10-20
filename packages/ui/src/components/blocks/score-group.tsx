import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'score-group' as const;

export const ScoreGroupProps = z.object({
  title: z.string().optional(),
});

export type ScoreGroupProps = z.input<typeof ScoreGroupProps>;

export const ScoreGroup = ({ title, children }: React.PropsWithChildren<ScoreGroupProps>) => {
  return (
    <div
      className="my-6 rounded-lg border p-5"
      style={{
        borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
        background: 'color-mix(in oklab, var(--background) 98%, black 2%)',
      }}
    >
      {title && <h3 className="text-base font-semibold mb-4">{title}</h3>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{children}</div>
    </div>
  );
};

export const ScoreGroupModule = {
  name,
  PropSchema: ScoreGroupProps,
  Component: ScoreGroup,
  acceptsChildren: true,
  manual: {
    name,
    oneLiner: 'Container for multiple Score blocks',
    description:
      'The ScoreGroup is a grid container for displaying multiple Score components together as a cohesive multi-axis assessment. Use it to present 3-6 related scores (e.g., evaluating different aspects of performance, quality, or fit). The grid layout ensures consistent spacing and alignment.',
    api: 'title (optional): Heading above the score grid. children (required): Score components (typically 3-6).',
    visual:
      'Rounded card (rounded-lg) with light background and border. Optional title at top (base semibold, mb-4). Responsive grid inside: 1 column on mobile, 2 columns on sm+. Gap of gap-3 between Score items. Padding p-5, margins my-6.',
    example:
      '<ScoreGroup title="Marketing Performance Assessment">\n\n<Score label="Content Quality" value={72} band="Intermediate" variant="ring" />\n<Score label="SEO Readiness" value={85} band="High" variant="ring" />\n<Score label="Conversion Optimization" value={58} band="Low" variant="ring" />\n<Score label="Analytics Setup" value={91} band="High" variant="ring" />\n\n</ScoreGroup>',
  },
} satisfies BlockModule<typeof ScoreGroupProps>;
