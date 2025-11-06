import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'score' as const;

export const ScoreProps = z.object({
  label: z.string(),
  value: z.coerce.number(),
  band: z.enum(['Low', 'Medium', 'High']),
  hint: z.string().optional(),
  variant: z.enum(['ring', 'bar', 'tile']).default('ring'),
});

export type ScoreProps = z.input<typeof ScoreProps>;

export const Score = ({ label, value, band, hint, variant = 'ring' }: ScoreProps) => {
  const clamped = Math.max(0, Math.min(100, value));
  const progressColor =
    band === 'Low'
      ? 'var(--destructive)'
      : band === 'High'
        ? 'var(--primary)'
        : 'color-mix(in oklab, var(--primary) 65%, var(--background) 35%)';
  const track = 'color-mix(in oklab, var(--foreground) 12%, var(--background) 88%)';

  const BandChip = (
    <span
      className="text-[11px] rounded-full px-2 py-0.5"
      style={{
        background: 'color-mix(in oklab, var(--primary) 10%, var(--background) 90%)',
        color: 'var(--foreground)',
      }}
    >
      {band}
    </span>
  );

  if (variant === 'bar') {
    return (
      <div
        className="rounded-lg ring-1 p-4 bg-background"
        style={
          {
            borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
            '--tw-ring-color': 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
          } as React.CSSProperties
        }
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">{label}</span>
          {BandChip}
        </div>
        <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ background: track }}>
          <div className="h-full" style={{ width: `${clamped}%`, background: progressColor }} />
        </div>
        <div
          className="mt-1 text-xs"
          style={{ color: 'color-mix(in oklab, var(--foreground) 60%, transparent 40%)' }}
        >
          {hint ?? `${clamped}%`}
        </div>
      </div>
    );
  }

  if (variant === 'tile') {
    const grade =
      clamped >= 90 ? 'A+' : clamped >= 80 ? 'A' : clamped >= 70 ? 'B' : clamped >= 60 ? 'C' : 'D';
    return (
      <div
        className="rounded-lg ring-1 p-4 flex items-center gap-4 bg-background"
        style={
          {
            borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
            '--tw-ring-color': 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
          } as React.CSSProperties
        }
      >
        <div
          className="flex h-12 w-12 items-center justify-center rounded-md text-base font-semibold"
          style={{ background: 'color-mix(in oklab, var(--primary) 12%, var(--background) 88%)' }}
        >
          {grade}
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">{label}</span>
            {BandChip}
          </div>
          {hint ? (
            <div
              className="text-xs mt-1"
              style={{ color: 'color-mix(in oklab, var(--foreground) 60%, transparent 40%)' }}
            >
              {hint}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  // ring (default)
  return (
    <div
      className="rounded-lg ring-1 p-4 bg-background"
      style={
        {
          borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
          '--tw-ring-color': 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
        } as React.CSSProperties
      }
    >
      <div className="flex items-center gap-4">
        <div className="relative h-16 w-16">
          <div className="absolute inset-0 rounded-full" style={{ background: track }} />
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: `conic-gradient(${progressColor} 0 ${clamped}%, ${track} ${clamped}% 100%)`,
            }}
          />
          <div className="absolute inset-1 rounded-full flex items-center justify-center bg-background">
            <span className="text-sm font-semibold">{clamped}</span>
          </div>
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">{label}</span>
            {BandChip}
          </div>
          {hint ? (
            <p
              className="text-xs mt-1"
              style={{ color: 'color-mix(in oklab, var(--foreground) 60%, transparent 40%)' }}
            >
              {hint}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export const ScoreModule = {
  name,
  PropSchema: ScoreProps,
  Component: Score,
  acceptsChildren: false,
  manual: {
    name,
    componentName: 'Score',
    oneLiner: 'Scored assessment display',
    description:
      'The Score block displays a single 0-100 numeric assessment with a visual representation and quality band. Use within ScoreGroup if there are more than 1 criteria to grade against. If using alone, render standalone. Three variants offer different visual styles.',
    props: {
      label: {
        type: 'string',
        required: true,
        description: 'Metric or category name',
      },
      value: {
        type: 'number',
        required: true,
        range: '0-100',
        description: 'Score value (automatically clamped to range)',
      },
      band: {
        type: 'enum',
        required: true,
        enumValues: ['Low', 'Medium', 'High'],
        description: 'Quality tier that determines color: Low=red, Medium=blended, High=primary',
      },
      hint: {
        type: 'string',
        required: false,
        description: 'Explanatory text below the score (defaults to percentage for bar variant)',
      },
      variant: {
        type: 'enum',
        required: false,
        enumValues: ['ring', 'bar', 'tile'],
        default: 'ring',
        description: 'Visual style: ring=circular progress, bar=horizontal bar, tile=letter grade',
      },
    },
    visual:
      'All variants render in rounded card with light background. RING: Circular conic-gradient progress with centered value. BAR: Horizontal progress bar with percentage fill. TILE: Letter grade badge (A+ to D based on score). Band chip is small rounded pill with variant-colored background.',
    example:
      '{ "component": "score", "props": { "label": "Content Quality", "value": 72, "band": "Medium", "hint": "Strong foundation with room for optimization", "variant": "ring" } }',
    acceptsChildren: false,
  },
} satisfies BlockModule<typeof ScoreProps>;
