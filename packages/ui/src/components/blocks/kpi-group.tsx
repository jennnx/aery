import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'kpi-group' as const;

export const KpiGroupProps = z.object({
  title: z.string().optional(),
});

export type KpiGroupProps = z.input<typeof KpiGroupProps>;

export const KpiGroup = ({ title, children }: React.PropsWithChildren<KpiGroupProps>) => {
  return (
    <div
      className="my-6 rounded-lg border p-5 bg-background"
      style={{
        borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
      }}
    >
      {title && <h3 className="text-base font-semibold mb-4">{title}</h3>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">{children}</div>
    </div>
  );
};

export const KpiGroupModule = {
  name,
  PropSchema: KpiGroupProps,
  Component: KpiGroup,
  acceptsChildren: true,
  manual: {
    name,
    oneLiner: 'Grid container for KPI cards',
    description:
      'The KpiGroup block is a grid container for displaying multiple Kpi components. Use it to present a dashboard-style summary of key metrics in a clean, scannable layout. Typically contains 2-6 Kpi children.',
    props: {
      title: {
        type: 'string',
        required: false,
        description: 'Optional heading above the KPI grid',
      },
      children: {
        type: 'array',
        required: true,
        description: 'Array of BlockSpec objects (typically 2-6 Kpi components)',
        notes:
          'Array of nested block specifications. Usually contains Kpi blocks but can contain other small blocks.',
      },
    },
    visual:
      'Rounded card with light background and border. Optional title at top. Responsive grid: 1 column mobile, 2 columns sm, 3 columns md+. Gap-3 between items.',
    example:
      '{ "component": "kpi-group", "props": { "title": "Current Performance", "children": [ { "component": "kpi", "props": { "label": "Monthly Visitors", "value": 12500, "delta": "+18%" } }, { "component": "kpi", "props": { "label": "Conversion Rate", "value": "3.2%", "delta": "-5%" } }, { "component": "kpi", "props": { "label": "Avg. Session", "value": "4m 32s" } } ] } }',
    acceptsChildren: true,
  },
} satisfies BlockModule<typeof KpiGroupProps>;
