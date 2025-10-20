import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'highlight' as const;

export const HighlightProps = z.object({
  title: z.string(),
  badge: z.string().optional(),
  variant: z.enum(['neutral', 'success', 'warning', 'destructive']).default('neutral'),
});

export type HighlightProps = z.input<typeof HighlightProps>;

export const Highlight = ({
  title,
  badge,
  variant = 'neutral',
  children,
}: React.PropsWithChildren<HighlightProps>) => {
  // Token-aligned colors using CSS variables to respect QuizThemeProvider
  const borderColorByVariant: Record<typeof variant, string> = {
    neutral: 'var(--ring)',
    success: 'color-mix(in oklab, green 20%, var(--background) 60%)',
    warning: 'color-mix(in oklab, orange 20%, var(--background) 60%)',
    destructive: 'var(--destructive)',
  } as const;

  const badgeBgByVariant: Record<typeof variant, string> = {
    neutral: 'color-mix(in oklab, var(--primary) 10%, var(--background) 90%)',
    success: 'color-mix(in oklab, green 14%, var(--background) 86%)',
    warning: 'color-mix(in oklab, orange 14%, var(--background) 86%)',
    destructive: 'color-mix(in oklab, var(--destructive) 16%, var(--background) 84%)',
  } as const;

  return (
    <div
      className="my-6 rounded-lg border p-4 pt-0 border-l-4"
      style={{
        borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
        borderLeftColor: borderColorByVariant[variant],
        background: 'color-mix(in oklab, var(--background) 98%, black 2%)',
      }}
    >
      <div className="flex items-center justify-between gap-3 mb-2">
        <h3 className="text-lg font-semibold leading-tight">{title}</h3>
        {badge && (
          <span
            className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium"
            style={{
              background: badgeBgByVariant[variant],
              color: 'var(--foreground)',
            }}
          >
            {badge}
          </span>
        )}
      </div>
      <div className="text-sm leading-relaxed" style={{ color: 'var(--foreground)' }}>
        {children}
      </div>
    </div>
  );
};

export const HighlightModule = {
  name,
  PropSchema: HighlightProps,
  Component: Highlight,
  acceptsChildren: true,
  manual: {
    name,
    oneLiner: 'Callout card for key insights',
    description:
      "The Highlight draws attention to a single important insight, recommendation, risk, or opportunity. Use it to elevate key findings so they don't get buried. Position strategically after Snapshot or ScoreGroup. Limit to 2-3 per page to preserve impact. Variants provide semantic color: neutral (general), success (wins), warning (risks), destructive (critical issues).",
    api: 'title (required): Insight heading. badge (optional): Label in top-right. variant (optional): "neutral" (default), "success" (green), "warning" (orange), or "destructive" (red). children (required): Rich text body.',
    visual:
      'Rounded card (rounded-lg) with light background and thick left accent border (border-l-4) color-coded by variant: neutral uses ring color, success is muted green, warning is muted orange, destructive uses theme red. Title is lg semibold. Optional badge is a rounded pill with variant-matched bg. Body is sm text at 60% opacity. Padding p-4, margins my-6.',
    example:
      '<Highlight variant="success" title="Quick Win Opportunity" badge="High Impact">\n\nYour blog posts average 2,000+ monthly views but lack any lead capture. Adding a simple content upgrade to your top 5 posts could generate 50-100 new leads per month with minimal effort.\n\n</Highlight>',
  },
} satisfies BlockModule<typeof HighlightProps>;
