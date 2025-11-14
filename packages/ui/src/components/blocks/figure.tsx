import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'figure' as const;

export const FigureProps = z.object({
  src: z.string(),
  caption: z.string().optional(),
  alt: z.string().optional(),
});

export type FigureProps = z.input<typeof FigureProps>;

export const Figure = ({ src, caption, alt }: FigureProps) => {
  return (
    <figure className="my-6">
      <div
        className="overflow-hidden rounded-lg border"
        style={{ borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)' }}
      >
        <img
          src={src || '/placeholder.svg'}
          alt={alt || caption || 'Figure'}
          className="!my-0 w-full h-auto object-cover object-center max-h-[480px]"
        />
      </div>
      {caption && (
        <figcaption
          className="mt-2 text-xs text-center"
          style={{ color: 'color-mix(in oklab, var(--foreground) 60%, transparent 40%)' }}
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
};

export const FigureModule = {
  name,
  PropSchema: FigureProps,
  Component: Figure,
  acceptsChildren: false,
  manual: {
    name,
    oneLiner: 'Image with optional caption',
    description:
      'Image with optional caption for diagrams, charts, screenshots. Use for illustrative content (avoid decorative). Max height: 480px. ALWAYS convert Markdown images (![](url)) to Figure.',
    props: {
      src: {
        type: 'url',
        required: true,
        description: 'Image URL',
      },
      caption: {
        type: 'string',
        required: false,
        description: 'Descriptive text displayed below the image',
      },
      alt: {
        type: 'string',
        required: false,
        description: 'Alt text for accessibility',
        default: 'caption or "Figure"',
      },
    },
    visual:
      'Bordered rounded container with image inside (max-h-480px). Optional caption below in xs text, centered, 60% opacity.',
    example:
      '{ "component": "figure", "props": { "src": "https://example.com/chart.png", "caption": "Monthly lead generation trends showing 40% increase after implementing email nurture", "alt": "Line chart of lead trends" } }',
    acceptsChildren: false,
  },
} satisfies BlockModule<typeof FigureProps>;
