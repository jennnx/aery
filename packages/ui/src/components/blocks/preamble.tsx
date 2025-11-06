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
    componentName: 'Preamble',
    oneLiner: 'Hero header for report pages',
    description:
      'The Preamble is the opening hero section of every report page. It sets context with a prominent title, optional eyebrow label, and optional subtitle. Always use this at the very top to introduce the topic. IMPORTANT: The Preamble component already renders the title as an <h1> tag, so do NOT include a separate h1 heading in the MDX content.',
    props: {
      title: {
        type: 'string',
        required: true,
        description: 'Main heading for the report',
      },
      eyebrow: {
        type: 'string',
        required: false,
        description: 'Small uppercase label above the title',
      },
      subtitle: {
        type: 'string',
        required: false,
        description: 'Supporting text below the title',
      },
      image: {
        type: 'url',
        required: false,
        description: 'Hero image URL',
        notes: 'Avoid if using hero-variant ProductPick to prevent competing visuals',
      },
      imageAlt: {
        type: 'string',
        required: false,
        description: 'Image alt text',
        default: 'title',
      },
    },
    visual:
      'Clean vertical stack with generous spacing: eyebrow (small, uppercase, 60% opacity) → title (bold 3xl) → subtitle (60% opacity) → optional full-width bordered image.',
    example:
      '{ "component": "preamble", "props": { "title": "Your Marketing Stack Analysis", "eyebrow": "Report", "subtitle": "Comprehensive assessment of your current tools and recommendations for optimization" } }',
    acceptsChildren: false,
  },
} satisfies BlockModule<typeof PreambleProps>;
