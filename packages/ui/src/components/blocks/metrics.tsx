import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'metrics' as const;

export const MetricsProps = z.object({
  title: z.string().optional(),
});

export type MetricsProps = z.input<typeof MetricsProps>;

export const Metrics = ({ title, children }: React.PropsWithChildren<MetricsProps>) => {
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

export const MetricsModule = {
  name,
  PropSchema: MetricsProps,
  Component: Metrics,
  acceptsChildren: true,
  manual: {
    name,
    componentName: 'Metrics',
    oneLiner: 'Grid container for KPI cards',
    description:
      'The Metrics block is a grid container for displaying multiple Kpi components. Use it to present a dashboard-style summary of key metrics in a clean, scannable layout. Typically contains 2-6 Kpi children.',
    props: {
      title: {
        type: 'string',
        required: false,
        description: 'Optional heading above the metrics grid',
      },
      children: {
        type: 'string',
        required: true,
        description: 'Kpi components (typically 2-6 instances)',
        notes: 'Usually contains Kpi blocks but can contain other small blocks',
      },
    },
    visual:
      'Rounded card with light background and border. Optional title at top. Responsive grid: 1 column mobile, 2 columns sm, 3 columns md+. Gap-3 between items.',
    example:
      '<Metrics title="Current Performance">\n\n<Kpi label="Monthly Visitors" value={12500} delta="+18%" />\n<Kpi label="Conversion Rate" value="3.2%" delta="-5%" />\n<Kpi label="Avg. Session" value="4m 32s" />\n\n</Metrics>',
    acceptsChildren: true,
  },
} satisfies BlockModule<typeof MetricsProps>;
