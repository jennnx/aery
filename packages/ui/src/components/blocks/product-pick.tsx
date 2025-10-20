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
    background: 'color-mix(in oklab, var(--background) 98%, black 2%)',
  };

  if (variant === 'hero') {
    return (
      <Wrapper
        {...(href ? { href, target: '_blank', rel: 'noreferrer' } : {})}
        className="group block rounded-2xl border shadow-sm transition-colors overflow-hidden no-underline"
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
        className="group block rounded-2xl border shadow-sm transition-colors p-5 no-underline"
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
      className="group block rounded-2xl border shadow-sm transition-colors p-5 no-underline"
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
    oneLiner: 'Product/solution recommendation card',
    description:
      'The ProductPick highlights a recommended solution, tool, or option. Use it to surface your top recommendation (hero variant) or present options within analysis (compact/simple). Three variants serve different contexts: hero for prominent top placement, compact for balanced image+text cards, simple for text-only cards.',
    api: 'title (required): Product/solution name. subtitle (optional): Tagline or category. description (optional): Brief explanation. href (optional): Makes entire card clickable link. image (optional): Product image URL. badge (optional): Label, defaults to "Your Match". variant (optional): "compact" (default, image+text horizontal), "hero" (large image on top), or "simple" (text-only). imageMaxHeight (optional): Max image height in px, defaults to 320. Does NOT accept children.',
    visual:
      'All variants render as rounded cards (rounded-2xl) with light background, border, and shadow. HERO: Full-width image on top (max-height controlled by imageMaxHeight) with 8% foreground background, title (2xl semibold), optional badge (xs pill, 12% primary bg), subtitle (base, 60% opacity), and description below. COMPACT: Horizontal layout with bordered rounded image on left, text stack on right (xl title, sm subtitle/description). SIMPLE: Text-only with xl title, sm subtitle/description, no image. When href is provided, entire card is clickable with hover transition.',
    example:
      '<ProductPick variant="hero" title="Recommended Product: HubSpot Marketing Hub" subtitle="All-in-one marketing platform" description="Best fit for your team size and growth trajectory. Combines email, automation, and analytics with strong CRM integration." image="https://example.com/hubspot.png" href="https://hubspot.com" imageMaxHeight={280} />',
  },
} satisfies BlockModule<typeof ProductPickProps>;
