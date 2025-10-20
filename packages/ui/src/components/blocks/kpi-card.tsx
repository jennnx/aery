import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'kpi' as const;

export const KpiProps = z.object({
  label: z.string(),
  value: z.union([z.string(), z.number()]),
  hint: z.string().optional(),
  delta: z.string().optional(),
});

export type KpiProps = z.input<typeof KpiProps>;

export const Kpi = ({ label, value, delta, hint }: KpiProps) => {
  return (
    <div
      className="rounded-md ring-1 p-4"
      style={
        {
          borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
          background: 'color-mix(in oklab, var(--background) 98%, black 2%)',
          '--tw-ring-color': 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
        } as React.CSSProperties
      }
    >
      <div className="flex items-baseline justify-between gap-3">
        <div
          className="text-sm font-medium"
          style={{ color: 'color-mix(in oklab, var(--foreground) 60%, transparent 40%)' }}
        >
          {label}
        </div>
        {delta ? (
          <div
            className="text-xs rounded-full px-2 py-0.5"
            style={{ background: 'color-mix(in oklab, var(--primary) 10%, var(--background) 90%)' }}
          >
            {delta}
          </div>
        ) : null}
      </div>
      <div className="mt-1 text-2xl font-semibold leading-tight">{value}</div>
      {hint ? (
        <div
          className="mt-1 text-xs"
          style={{ color: 'color-mix(in oklab, var(--foreground) 60%, transparent 40%)' }}
        >
          {hint}
        </div>
      ) : null}
    </div>
  );
};

export const KpiModule = {
  name,
  PropSchema: KpiProps,
  Component: Kpi,
  acceptsChildren: false,
  manual: {
    name,
    oneLiner: 'Individual KPI metric card',
    description:
      'The Kpi block displays a single key performance indicator with label, prominent value, and optional change indicator or hint. Typically used inside Metrics containers for dashboard-style summaries. Use for 2-6 important metrics to anchor a section. Keep labels concise and humanize large numbers (e.g., "12.5k" not "12500").',
    api: 'label (required): Metric name. value (required): String or number to display prominently. delta (optional): Change indicator (e.g., "+18%", "↑ 2.3k"). hint (optional): Explanatory subtext. Does NOT accept children.',
    visual:
      'Compact rounded card (rounded-md, ring-1) with light background. Label displays at top (sm medium, 60% opacity). Value is large and bold (2xl semibold, tight leading) below label. Optional delta appears as small rounded pill in top-right (xs text, 10% primary bg). Optional hint shows at bottom (xs, 60% opacity). Padding p-4.',
    example:
      '<Kpi label="Monthly Visitors" value={12500} delta="+18%" hint="Up from 10.6k last month" />',
  },
} satisfies BlockModule<typeof KpiProps>;
