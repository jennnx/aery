import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'product-pick' as const;

export const ProductPickProps = z.object({
  title: z.string(),
  subtitle: z
    .string()
    .optional()
    .describe(
      "Recommend to start the title with something like 'Recommended: ' or 'Best Plan: ' or something of the likes."
    ),
  description: z.string().optional(),
  href: z.string().url().optional(),
  image: z.string().url().optional(),
  badge: z.string().optional().default('Your Match'),
  variant: z.enum(['compact', 'hero', 'simple']).default('compact'),
  imageMaxHeight: z.coerce.number().optional().default(320),
});

export type ProductPickProps = z.input<typeof ProductPickProps>;

export const ProductPick = ({
  title,
  subtitle,
  description,
  href,
  image,
  badge = 'Your Match',
  variant = 'compact',
  imageMaxHeight = 320,
}: ProductPickProps) => {
  const Wrapper: React.ElementType = href ? 'a' : 'div';
  const baseStyle = {
    borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
  };

  if (variant === 'hero') {
    return (
      <Wrapper
        {...(href ? { href, target: '_blank', rel: 'noreferrer' } : {})}
        className="group block rounded-2xl border shadow-sm transition-colors overflow-hidden no-underline bg-background"
        style={{ ...baseStyle, cursor: href ? ('pointer' as const) : undefined }}
      >
        {image ? (
          <div
            className="relative w-full flex justify-center rounded-t-2xl"
            style={{
              background: 'color-mix(in oklab, var(--foreground) 8%, var(--background) 92%)',
            }}
          >
            <img
              src={image}
              alt=""
              className="w-full object-cover rounded-lg !my-0"
              style={{
                maxHeight: imageMaxHeight,
                height: imageMaxHeight,
              }}
            />
          </div>
        ) : null}
        <div className="p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-2xl font-semibold leading-tight">{title}</h3>
            {badge ? (
              <span
                className="text-xs rounded-full px-2 py-0.5"
                style={{
                  background: 'color-mix(in oklab, var(--primary) 12%, var(--background) 88%)',
                }}
              >
                {badge}
              </span>
            ) : null}
          </div>
          {subtitle ? (
            <p
              className="text-base mt-1"
              style={{ color: 'color-mix(in oklab, var(--foreground) 60%, transparent 40%)' }}
            >
              {subtitle}
            </p>
          ) : null}
          {description ? <p className="text-base mt-3 leading-relaxed">{description}</p> : null}
        </div>
      </Wrapper>
    );
  }

  if (variant === 'simple') {
    return (
      <Wrapper
        {...(href ? { href, target: '_blank', rel: 'noreferrer' } : {})}
        className="group block rounded-2xl border shadow-sm transition-colors p-5 no-underline bg-background"
        style={{ ...baseStyle, cursor: href ? ('pointer' as const) : undefined }}
      >
        <div className="flex-1">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-xl font-semibold leading-tight">{title}</h3>
            {badge ? (
              <span
                className="text-xs rounded-full px-2 py-0.5"
                style={{
                  background: 'color-mix(in oklab, var(--primary) 12%, var(--background) 88%)',
                }}
              >
                {badge}
              </span>
            ) : null}
          </div>
          {subtitle ? (
            <p
              className="text-sm mt-1"
              style={{ color: 'color-mix(in oklab, var(--foreground) 60%, transparent 40%)' }}
            >
              {subtitle}
            </p>
          ) : null}
          {description ? <p className="text-sm mt-3 leading-relaxed">{description}</p> : null}
        </div>
      </Wrapper>
    );
  }

  // compact (default)
  return (
    <Wrapper
      {...(href ? { href, target: '_blank', rel: 'noreferrer' } : {})}
      className="group block rounded-2xl border shadow-sm transition-colors p-5 no-underline bg-background"
      style={{ ...baseStyle, cursor: href ? ('pointer' as const) : undefined }}
    >
      <div className="flex flex-col gap-8 sm:flex-row sm:items-start">
        {image ? (
          <div
            className="shrink-0 overflow-hidden rounded-lg border items-center justify-center flex"
            style={{
              borderColor: 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)',
            }}
          >
            <img src={image} alt="" className="object-cover !my-0" />
          </div>
        ) : null}
        <div className="flex-1">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-xl font-semibold leading-tight">{title}</h3>
            {badge ? (
              <span
                className="text-xs rounded-full px-2 py-0.5"
                style={{
                  background: 'color-mix(in oklab, var(--primary) 12%, var(--background) 88%)',
                }}
              >
                {badge}
              </span>
            ) : null}
          </div>
          {subtitle ? (
            <p
              className="text-sm mt-1"
              style={{ color: 'color-mix(in oklab, var(--foreground) 60%, transparent 40%)' }}
            >
              {subtitle}
            </p>
          ) : null}
          {description ? <p className="text-sm mt-3 leading-relaxed">{description}</p> : null}
        </div>
      </div>
    </Wrapper>
  );
};

export const ProductPickModule = {
  name,
  PropSchema: ProductPickProps,
  Component: ProductPick,
  acceptsChildren: false,
  manual: {
    name,
    componentName: 'ProductPick',
    oneLiner: 'Product/solution recommendation card',
    description:
      'The ProductPick highlights a recommended solution, tool, or option. Use it to surface your top recommendation or present options within analysis. Three variants serve different contexts.',
    props: {
      title: {
        type: 'string',
        required: true,
        description: 'Product or solution name',
      },
      subtitle: {
        type: 'string',
        required: false,
        description: 'Tagline or category (e.g., "All-in-one marketing platform")',
      },
      description: {
        type: 'string',
        required: false,
        description: 'Brief explanation of why this is recommended',
      },
      href: {
        type: 'url',
        required: false,
        description: 'Makes entire card a clickable link',
      },
      image: {
        type: 'url',
        required: false,
        description: 'Product image URL',
      },
      badge: {
        type: 'string',
        required: false,
        default: 'Your Match',
        description: 'Badge label in top-right corner',
      },
      variant: {
        type: 'enum',
        required: false,
        enumValues: ['compact', 'hero', 'simple'],
        default: 'compact',
        description:
          'Visual style: compact=horizontal image+text, hero=large image on top, simple=text-only',
      },
      imageMaxHeight: {
        type: 'number',
        required: false,
        default: 320,
        description: 'Maximum image height in pixels (hero variant only)',
      },
    },
    visual:
      'Rounded cards with light background, border, and shadow. HERO: Full-width image on top, title, badge, subtitle, description. COMPACT: Horizontal layout with image on left, text on right. SIMPLE: Text-only, no image.',
    example:
      '{ "component": "product-pick", "props": { "variant": "hero", "title": "Recommended Product: HubSpot Marketing Hub", "subtitle": "All-in-one marketing platform", "description": "Best fit for your team size and growth trajectory. Combines email, automation, and analytics with strong CRM integration.", "image": "https://example.com/hubspot.png", "href": "https://hubspot.com", "imageMaxHeight": 280 } }',
    acceptsChildren: false,
  },
} satisfies BlockModule<typeof ProductPickProps>;
