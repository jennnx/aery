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
      className="rounded-md ring-1 p-4 bg-background"
      style={
        {
          borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
          '--tw-ring-color': 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
        } as React.CSSProperties
      }
    >
      <div
        className="text-sm font-medium"
        style={{ color: 'color-mix(in oklab, var(--foreground) 60%, transparent 40%)' }}
      >
        {label}
      </div>
      {delta ? (
        <div className="mt-1">
          <span
            className="inline-flex max-w-full items-center rounded-full px-2 py-0.5 text-xs font-medium leading-tight"
            style={{
              background: 'color-mix(in oklab, var(--primary) 10%, var(--background) 90%)',
              color: 'color-mix(in oklab, var(--foreground) 85%, transparent 15%)',
              lineHeight: 1.1,
            }}
          >
            <span className="truncate">{delta}</span>
          </span>
        </div>
      ) : null}
      <div className="mt-2 text-2xl font-semibold leading-tight">{value}</div>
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
      'The Kpi block displays a single key performance indicator with label, prominent value, and optional change indicator or hint. Typically used inside KpiGroup containers for dashboard-style summaries.',
    props: {
      label: {
        type: 'string',
        required: true,
        description: 'Metric name (keep concise)',
      },
      value: {
        type: 'string',
        required: true,
        description: 'String or number to display prominently (e.g., "12.5k", "3.2%", 4500)',
        notes: 'Can be string or number - humanize large numbers for readability',
      },
      delta: {
        type: 'string',
        required: false,
        description: 'Change indicator shown as badge (e.g., "+18%", "↑ 2.3k", "-5%")',
      },
      hint: {
        type: 'string',
        required: false,
        description: 'Explanatory subtext below the value',
      },
    },
    visual:
      'Compact rounded card with light background. Label at top with 60% opacity. Large bold value (2xl) below. Optional delta badge in top-right corner. Optional hint at bottom.',
    example:
      '{ "component": "kpi", "props": { "label": "Monthly Visitors", "value": 12500, "delta": "+18%", "hint": "Up from 10.6k last month" } }',
    acceptsChildren: false,
  },
} satisfies BlockModule<typeof KpiProps>;
