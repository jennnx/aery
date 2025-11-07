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
      className="my-6 rounded-lg border p-5 bg-background"
      style={{
        borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
      }}
    >
      {title && <h3 className="text-base font-semibold mb-4 mt-2">{title}</h3>}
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
      'The ScoreGroup is a grid container for displaying multiple Score components together as a cohesive multi-axis assessment. Use it to present 2-6 related scores (e.g., evaluating different aspects of performance, quality, or fit).',
    props: {
      title: {
        type: 'string',
        required: false,
        description: 'Optional heading above the score grid',
      },
      children: {
        type: 'array',
        required: true,
        description: 'Array of BlockSpec objects (typically 2-6 Score components)',
        notes: 'Array of nested block specifications. MUST contain Score components as children.',
      },
    },
    visual:
      'Rounded card with light background and border. Optional title at top. Responsive grid: 1 column on mobile, 2 columns on desktop. Consistent gap-3 spacing between items.',
    example:
      '{ "component": "score-group", "props": { "title": "Marketing Performance Assessment", "children": [ { "component": "score", "props": { "label": "Content Quality", "value": 72, "band": "Medium", "variant": "ring" } }, { "component": "score", "props": { "label": "SEO Readiness", "value": 85, "band": "High", "variant": "ring" } }, { "component": "score", "props": { "label": "Conversion Optimization", "value": 58, "band": "Low", "variant": "ring" } }, { "component": "score", "props": { "label": "Analytics Setup", "value": 91, "band": "High", "variant": "ring" } } ] } }',
    acceptsChildren: true,
  },
} satisfies BlockModule<typeof ScoreGroupProps>;
