import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'snapshot' as const;

export const SnapshotProps = z.object({
  badge: z.string().optional(),
  title: z.string().optional().default('TL;DR'),
});

export type SnapshotProps = z.input<typeof SnapshotProps>;

export const SnapShot = ({
  badge,
  title = 'TL;DR',
  children,
}: React.PropsWithChildren<SnapshotProps>) => {
  return (
    <div
      className="my-8 rounded-2xl border p-6 pt-0 shadow-sm relative overflow-hidden bg-background"
      style={{
        borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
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
  Component: SnapShot,
  acceptsChildren: true,
  manual: {
    name,
    componentName: 'SnapShot',
    oneLiner: 'Executive summary TL;DR card',
    description:
      'The SnapShot surfaces the most important takeaways at a glance. Use it immediately after Preamble for a concise executive summary (3-5 lines max). Perfect for key findings or critical insights readers should know even if they skim.',
    props: {
      title: {
        type: 'string',
        required: false,
        default: 'TL;DR',
        description: 'Heading for the summary card',
      },
      badge: {
        type: 'string',
        required: false,
        description: 'Optional label badge in top-right (e.g., "Updated", "Key Findings")',
      },
      children: {
        type: 'string',
        required: true,
        description:
          'Markdown summary body (richText). Keep concise (3–5 lines). Use Markdown only—no HTML/JSX or component placeholders inside.',
      },
    },
    visual:
      'Rounded card with subtle shadow and light background. Gradient accent bar along top edge. Title is xl semibold. Optional badge is small rounded pill. Body text with relaxed leading.',
    example:
      '{ "component": "snapshot", "props": { "title": "Bottom Line", "badge": "Key Findings", "richText": "- Your current funnel has 2–3 quick wins (high ROI)\\n- Focus on lead nurture to lift conversion in 30–60 days\\n- Prioritize one channel to avoid dilution" } }',
    acceptsChildren: true,
  },
} satisfies BlockModule<typeof SnapshotProps>;
