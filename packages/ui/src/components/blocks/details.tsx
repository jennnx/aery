import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { z } from 'zod';
import type { BlockModule } from './registry';

export const name = 'details' as const;

export const DetailsProps = z.object({
  title: z.string(),
  description: z.string().optional(),
  open: z.coerce.boolean().default(false),
});

export type DetailsProps = z.input<typeof DetailsProps>;

export const Details = ({
  title,
  description,
  open = false,
  children,
}: React.PropsWithChildren<DetailsProps>) => {
  const [isOpen, setIsOpen] = useState(open);
  const panelId = `details-panel-${title?.toLowerCase().replace(/[^a-z0-9]+/g, '-') ?? 'content'}`;

  const borderColor = 'color-mix(in oklab, var(--foreground) 25%, var(--background) 75%)';

  return (
    <div
      className="rounded-lg ring-1 overflow-hidden"
      style={{ borderColor, '--tw-ring-color': borderColor } as React.CSSProperties}
    >
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className="w-full flex items-center justify-between px-4 py-1 transition-colors focus-visible:outline-none"
      >
        <div className="text-left">
          <p className="font-semibold text-sm">{title}</p>
          {description && (
            <p
              className="text-xs mt-1"
              style={{ color: 'color-mix(in oklab, var(--foreground) 60%, transparent 40%)' }}
            >
              {description}
            </p>
          )}
        </div>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div id={panelId} className="border-t px-4 py-3 text-sm" style={{ borderColor }}>
          {children}
        </div>
      )}
    </div>
  );
};

export const DetailsModule = {
  name,
  PropSchema: DetailsProps,
  Component: Details,
  acceptsChildren: true,
  manual: {
    name,
    oneLiner: 'Collapsible accordion panel',
    description:
      'The Details block creates a collapsible disclosure panel for tucking away supplementary content. Use it for methodology notes, caveats, technical details, or anything that adds context without cluttering the main flow. Readers can expand it when they want more depth. Starts collapsed by default unless open={true}.',
    api: 'title (required): Header text for the panel. description (optional): Subtext below title (always visible). open (optional): Boolean to start expanded, defaults to false (collapsed). children (required): Content hidden behind the disclosure.',
    visual:
      'Rounded bordered container (ring-1) with clickable header button. Header shows title (sm semibold) and optional description (xs, 60% opacity) on left, chevron icon (w-4 h-4) on right that rotates 180° when open. When expanded, content area appears below with top border, padding px-4 py-3, sm text. Smooth transitions on chevron rotation and hover states.',
    example:
      '<Details title="Methodology" description="How we calculated these scores" open={false}>\n\nScores are based on weighted analysis of 15+ factors including page load speed, mobile responsiveness, content structure, and meta tag optimization. Each factor is assessed against industry benchmarks and best practices.\n\n</Details>',
  },
} satisfies BlockModule<typeof DetailsProps>;
