import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'score' as const;

export const ScoreProps = z.object({
  label: z.string(),
  value: z.coerce.number(),
  band: z.enum(['Low', 'Intermediate', 'High']),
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
        className="rounded-lg ring-1 p-4"
        style={
          {
            borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
            background: 'color-mix(in oklab, var(--background) 98%, black 2%)',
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
        className="rounded-lg ring-1 p-4 flex items-center gap-4"
        style={
          {
            borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
            background: 'color-mix(in oklab, var(--background) 98%, black 2%)',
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
      className="rounded-lg ring-1 p-4"
      style={
        {
          borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
          background: 'color-mix(in oklab, var(--background) 98%, black 2%)',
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
          <div
            className="absolute inset-1 rounded-full flex items-center justify-center"
            style={{ background: 'color-mix(in oklab, var(--background) 98%, black 2%)' }}
          >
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
    oneLiner: 'Scored assessment display',
    description:
      'The Score block displays a single 0-100 numeric assessment with a visual representation and quality band. Typically used inside ScoreGroup for multi-axis evaluations, but can be standalone. Three variants offer different visual styles: ring (circular progress), bar (horizontal bar chart), tile (letter grade card). Band determines color: Low (red/destructive), Intermediate (blended primary), High (primary).',
    api: 'label (required): Metric name. value (required): Score from 0-100 (auto-clamped). band (required): Quality tier—"Low", "Intermediate", or "High". hint (optional): Explanatory text, defaults to percentage for bar variant. variant (optional): "ring" (default, circular), "bar" (horizontal progress), or "tile" (letter grade). Does NOT accept children.',
    visual:
      'All variants render in rounded card with light background and ring. RING: Circular conic-gradient progress (h-16 w-16) with centered value, label and band chip to the right, optional hint below. BAR: Label and band chip on top, horizontal progress bar (h-2.5) with percentage fill, hint/percentage below. TILE: Letter grade badge on left (12x12, A+ to D based on score), label and band chip on right, optional hint below. Band chip is small rounded pill (11px text) with 10% primary background.',
    example:
      '<Score label="Content Quality" value={72} band="Intermediate" hint="Strong foundation with room for optimization" variant="ring" />',
  },
} satisfies BlockModule<typeof ScoreProps>;
