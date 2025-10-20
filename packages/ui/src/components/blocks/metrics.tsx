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
      className="my-6 rounded-lg border p-5"
      style={{
        borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
        background: 'color-mix(in oklab, var(--background) 98%, black 2%)',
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
    oneLiner: 'Grid container for KPI cards',
    description:
      'The Metrics block is a grid container for displaying multiple KpiCard components. Use it to present a dashboard-style summary of key metrics in a clean, scannable layout. Typically contains 2-6 KpiCard children. The grid automatically adjusts from 1 column (mobile) to 2 (tablet) to 3 (desktop).',
    api: 'title (optional): Heading above the grid. children (required): Typically KpiCard components, but can contain other small blocks.',
    visual:
      'Rounded card (rounded-lg) with light background and border. Optional title at top (base semibold, mb-4). Responsive grid inside: 1 column on mobile, 2 on sm screens, 3 on md+. Gap of gap-3 between items. Padding p-5, margins my-6.',
    example:
      '<Metrics title="Current Performance">\n\n<KpiCard label="Monthly Visitors" value={12500} change={18} trend="up" />\n<KpiCard label="Conversion Rate" value="3.2%" change={-5} trend="down" />\n<KpiCard label="Avg. Session" value="4m 32s" />\n\n</Metrics>',
  },
} satisfies BlockModule<typeof MetricsProps>;
