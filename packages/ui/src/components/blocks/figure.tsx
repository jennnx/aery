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
      'The Figure displays an image with optional caption, typically used to support analysis with diagrams, charts, or screenshots. Use for illustrative content that adds value—avoid purely decorative images. Images are capped at 480px height to prevent dominating the page.',
    api: 'src (required): Image URL. caption (optional): Descriptive text below image. alt (optional): Alt text, defaults to caption or "Figure". Does NOT accept children.',
    visual:
      'Bordered rounded container (rounded-lg, 25% foreground border) with image inside using object-cover and max-h-[480px]. Optional caption below in xs text, centered, 60% opacity. Vertical margins my-6.',
    example:
      '<Figure src="https://example.com/chart.png" caption="Monthly lead generation trends showing 40% increase after implementing email nurture" alt="Line chart of lead trends" />',
  },
} satisfies BlockModule<typeof FigureProps>;
