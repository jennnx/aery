import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'paragraph-summary' as const;

export const ParagraphSummaryProps = z.object({
  badge: z.string().optional(),
  title: z.string().optional().default('TL;DR'),
  body: z.string(),
});

export type ParagraphSummaryProps = z.input<typeof ParagraphSummaryProps>;

export const ParagraphSummary = ({ badge, title = 'TL;DR', body }: ParagraphSummaryProps) => {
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
        className="text-base leading-relaxed whitespace-pre-line"
        style={{ color: 'color-mix(in oklab, var(--foreground) 90%, transparent 10%)' }}
      >
        {body}
      </div>
    </div>
  );
};

export const ParagraphSummaryModule = {
  name,
  PropSchema: ParagraphSummaryProps,
  Component: ParagraphSummary,
  acceptsChildren: false,
  manual: {
    name,
    oneLiner: 'Paragraph-formatted executive summary card',
    description:
      'Surfaces key takeaways as plain text. Use after Preamble for executive summary. Keep to 2-3 sentences. This is NOT an outline of the report—it highlights only the most important takeaways. Plain text only—no markdown.',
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
      body: {
        type: 'string',
        required: true,
        description: 'Plain text summary body. Keep to 2-3 sentences. No markdown formatting.',
      },
    },
    visual:
      'Rounded card with subtle shadow and light background. Gradient accent bar along top edge. Title is xl semibold. Optional badge is small rounded pill. Body text with relaxed leading, preserves line breaks.',
    example:
      '<ParagraphSummary title="Bottom Line" badge="Key Findings" body="Your current funnel has 2–3 quick wins with high ROI. Focus on lead nurture to lift conversion in 30–60 days. Prioritize one channel to avoid dilution." />',
    acceptsChildren: false,
  },
} satisfies BlockModule<typeof ParagraphSummaryProps>;
