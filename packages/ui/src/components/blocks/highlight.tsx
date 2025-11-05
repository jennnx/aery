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
      className="my-8 rounded-lg border p-4 pt-0 border-l-4 bg-background"
      style={{
        borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
        borderLeftColor: borderColorByVariant[variant],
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
    componentName: 'Highlight',
    oneLiner: 'Callout card for key insights',
    description:
      "The Highlight draws attention to a single important insight, recommendation, risk, or opportunity. Use it to elevate key findings so they don't get buried. Position strategically after SnapShot or ScoreGroup. Limit to 2-3 per page to preserve impact.",
    props: {
      title: {
        type: 'string',
        required: true,
        description: 'Insight or recommendation heading',
      },
      badge: {
        type: 'string',
        required: false,
        description: 'Optional label badge in top-right corner',
      },
      variant: {
        type: 'enum',
        required: false,
        enumValues: ['neutral', 'success', 'warning', 'destructive'],
        default: 'neutral',
        description:
          'Semantic color coding: neutral=general, success=green/wins, warning=orange/risks, destructive=red/critical',
      },
      children: {
        type: 'string',
        required: true,
        description: 'Rich text body content explaining the insight',
      },
    },
    visual:
      'Rounded card with light background and thick left accent border (border-l-4) color-coded by variant. Title is lg semibold. Optional badge is a rounded pill with variant-matched background. Body text at 60% opacity.',
    example:
      '<Highlight variant="success" title="Quick Win Opportunity" badge="High Impact">\n\nYour blog posts average 2,000+ monthly views but lack any lead capture. Adding a simple content upgrade to your top 5 posts could generate 50-100 new leads per month with minimal effort.\n\n</Highlight>',
    acceptsChildren: true,
  },
} satisfies BlockModule<typeof HighlightProps>;
