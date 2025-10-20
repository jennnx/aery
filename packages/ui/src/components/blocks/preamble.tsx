import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'preamble' as const;

export const PreambleProps = z.object({
  eyebrow: z.string().optional(),
  title: z.string(),
  subtitle: z.string().optional(),
  image: z.string().optional(),
  imageAlt: z.string().optional(),
});

export type PreambleProps = z.input<typeof PreambleProps>;

export const Preamble = ({ eyebrow, title, subtitle, image, imageAlt }: PreambleProps) => {
  return (
    <div className="mb-8">
      {eyebrow && (
        <div
          className="text-xs uppercase tracking-wide mb-2 font-medium"
          style={{ color: 'color-mix(in oklab, var(--foreground) 60%, transparent 40%)' }}
        >
          {eyebrow}
        </div>
      )}
      <h1 className="text-3xl font-bold leading-tight mb-0">{title}</h1>
      {subtitle && (
        <p
          className="text-base leading-relaxed"
          style={{ color: 'color-mix(in oklab, var(--foreground) 60%, transparent 40%)' }}
        >
          {subtitle}
        </p>
      )}
      {image && (
        <div
          className="mt-4 rounded-lg overflow-hidden border"
          style={{
            borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
          }}
        >
          <img src={image} alt={imageAlt || title} className="!my-0 w-full h-full object-cover" />
        </div>
      )}
    </div>
  );
};

export const PreambleModule = {
  name,
  PropSchema: PreambleProps,
  Component: Preamble,
  acceptsChildren: false,
  manual: {
    name,
    oneLiner: 'Hero header for report pages',
    description:
      'The Preamble is the opening hero section of every report page. It sets context with a prominent title, optional eyebrow label, and optional subtitle. Always use this at the very top to introduce the topic. The optional image provides visual context but should be avoided if using a hero-variant ProductPick to prevent competing visuals.',
    api: 'title (required): Main heading. eyebrow (optional): Small uppercase label above title. subtitle (optional): Supporting text below title. image (optional): Hero image URL. imageAlt (optional): Alt text, defaults to title. Does NOT accept children.',
    visual:
      'Clean vertical stack with generous spacing (mb-8): eyebrow (small, uppercase, 60% opacity) → title (bold 3xl, tight leading) → subtitle (base size, 60% opacity, relaxed leading) → optional image (full-width, bordered rounded banner). Uses theme colors throughout.',
    example:
      '<Preamble title="Your Marketing Stack Analysis" eyebrow="Report" subtitle="Comprehensive assessment of your current tools and recommendations for optimization" />',
  },
} satisfies BlockModule<typeof PreambleProps>;
