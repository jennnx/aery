import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'snapshot' as const;

export const SnapshotProps = z.object({
  badge: z.string().optional(),
  title: z.string().optional().default('TL;DR'),
});

export type SnapshotProps = z.input<typeof SnapshotProps>;

export const Snapshot = ({
  badge,
  title = 'TL;DR',
  children,
}: React.PropsWithChildren<SnapshotProps>) => {
  return (
    <div
      className="my-8 rounded-2xl border p-6 pt-0 shadow-sm relative overflow-hidden"
      style={{
        borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
        background: 'color-mix(in oklab, var(--background) 98%, black 2%)',
      }}
    >
      {/* Subtle top accent bar to signal importance */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-1.5 "
        style={{
          background:
            'linear-gradient(to right, color-mix(in oklab, var(--primary) 55%, transparent), color-mix(in oklab, var(--primary) 15%, transparent))',
        }}
      />
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {badge && (
          <span
            className="text-xs font-medium px-2 py-0.5 rounded-full"
            style={{
              background: 'color-mix(in oklab, var(--primary) 12%, var(--background) 88%)',
              color: 'var(--foreground)',
            }}
          >
            {badge}
          </span>
        )}
      </div>
      <div
        className="text-base leading-relaxed space-y-2"
        style={{ color: 'color-mix(in oklab, var(--foreground) 90%, transparent 10%)' }}
      >
        {children}
      </div>
    </div>
  );
};

export const SnapshotModule = {
  name,
  PropSchema: SnapshotProps,
  Component: Snapshot,
  acceptsChildren: false,
  manual: {
    name,
    oneLiner: 'Executive summary TL;DR card',
    description:
      'The Snapshot surfaces the most important takeaways at a glance. Use it immediately after Preamble for a concise executive summary (3-5 lines max). The visual prominence (gradient accent bar, elevated card) signals priority. Perfect for key findings or critical insights readers should know even if they skim.',
    api: 'title (optional): Heading, defaults to "TL;DR". badge (optional): Label in top-right (e.g., "Updated"). children (required): Rich text summary body—keep concise.',
    visual:
      'Rounded card (rounded-2xl) with subtle shadow and light background. Gradient accent bar along top edge (55% to 15% primary opacity). Title is xl semibold. Optional badge is a small rounded pill (12% primary bg). Body text is base size with relaxed leading (space-y-2), 90% opacity. Generous padding (p-6).',
    example:
      '<Snapshot title="Bottom Line" badge="Key Findings">\n\nBased on your current traffic and conversion patterns, implementing an email nurture sequence could increase qualified leads by 40-60% within 90 days. Your existing content is strong but under-leveraged for lead generation.\n\n</Snapshot>',
  },
} satisfies BlockModule<typeof SnapshotProps>;
