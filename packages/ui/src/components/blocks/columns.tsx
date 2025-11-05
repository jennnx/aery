import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'columns' as const;

export const ColumnsProps = z.object({
  layout: z.enum(['two', 'three']),
  title: z.string().optional(),
});

export type ColumnsProps = z.input<typeof ColumnsProps>;

export const Columns = ({ layout, title, children }: React.PropsWithChildren<ColumnsProps>) => {
  const gridClass = layout === 'two' ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className="my-6">
      {title && <h2 className="text-xl font-semibold mb-4">{title}</h2>}
      <div className={`grid grid-cols-1 ${gridClass} gap-6`}>{children}</div>
    </div>
  );
};

export const ColumnsModule = {
  name,
  PropSchema: ColumnsProps,
  Component: Columns,
  acceptsChildren: true,
  manual: {
    name,
    componentName: 'Columns',
    oneLiner: 'Multi-column grid layout container',
    description:
      'The Columns block creates a responsive multi-column grid for laying out child blocks side-by-side. Use it for comparing options, showing related content in parallel, or creating visual balance. Content automatically stacks on mobile.',
    props: {
      layout: {
        type: 'enum',
        required: true,
        enumValues: ['two', 'three'],
        description: 'Column count: two=2 columns on sm+, three=2 on sm/3 on lg+',
      },
      title: {
        type: 'string',
        required: false,
        description: 'Optional heading above the grid',
      },
      children: {
        type: 'string',
        required: true,
        description: 'Any blocks or content to arrange in columns',
      },
    },
    visual:
      'Optional title followed by responsive grid. TWO: 1 column mobile, 2 columns sm+. THREE: 1 column mobile, 2 columns sm, 3 columns lg+. Gap-6 between items.',
    example:
      '<Columns layout="two" title="Recommended Solutions">\n\n<ProductPick variant="simple" title="HubSpot" subtitle="Best for your team size" />\n<ProductPick variant="simple" title="Mailchimp" subtitle="Budget-friendly alternative" />\n\n</Columns>',
    acceptsChildren: true,
  },
} satisfies BlockModule<typeof ColumnsProps>;
