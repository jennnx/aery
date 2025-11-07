import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'bullet-summary' as const;

export const BulletSummaryProps = z.object({
  badge: z.string().optional(),
  title: z.string().optional().default('TL;DR'),
  content: z.array(z.string()),
});

export type BulletSummaryProps = z.input<typeof BulletSummaryProps>;

export const BulletSummary = ({ badge, title = 'TL;DR', content }: BulletSummaryProps) => {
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
      <div className="flex items-center justify-between">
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
      <ul
        className="text-base leading-6 space-y-1 list-disc"
        style={{ color: 'color-mix(in oklab, var(--foreground) 90%, transparent 10%)' }}
      >
        {content.map(item => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
};

export const BulletSummaryModule = {
  name,
  PropSchema: BulletSummaryProps,
  Component: BulletSummary,
  acceptsChildren: false,
  manual: {
    name,
    oneLiner: 'Bullet-point executive summary card',
    description:
      'The BulletSummary surfaces the most important takeaways at a glance as a bulleted list. Use it immediately after Preamble for a concise executive summary (3-5 bullet points). Perfect for key findings or critical insights readers should know even if they skim.',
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
      content: {
        type: 'array',
        required: true,
        description: 'Array of strings, each rendered as a bullet point (typically 3-5 items)',
      },
    },
    visual:
      'Rounded card with subtle shadow and light background. Gradient accent bar along top edge. Title is xl semibold. Optional badge is small rounded pill. Bulleted list with relaxed leading.',
    example:
      '{ "component": "bullet-summary", "props": { "title": "Bottom Line", "badge": "Key Findings", "content": ["Your current funnel has 2–3 quick wins (high ROI)", "Focus on lead nurture to lift conversion in 30–60 days", "Prioritize one channel to avoid dilution"] } }',
    acceptsChildren: false,
  },
} satisfies BlockModule<typeof BulletSummaryProps>;
