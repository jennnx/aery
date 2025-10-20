import { ExternalLink } from 'lucide-react';
import { z } from 'zod';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '../item';
import type { BlockModule } from './registry';

export const name = 'resources' as const;

export const ResourceProps = z.object({
  title: z.string(),
  description: z.string().optional(),
  url: z.string().url(),
});

export type ResourceProps = z.input<typeof ResourceProps>;
export const Resource = ({ title, description, url }: ResourceProps) => {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="not-prose cursor-pointer group"
    >
      <Item variant="outline" className="group-hover:bg-gray-100 my-2">
        <ItemContent>
          <ItemTitle className="font-semibold">{title}</ItemTitle>
          {description ? <ItemDescription>{description}</ItemDescription> : null}
        </ItemContent>
        <ItemActions>
          <ExternalLink className="h-5 w-5" />
        </ItemActions>
      </Item>
    </a>
  );
};

export const ResourceModule = {
  name,
  PropSchema: ResourceProps,
  Component: Resource,
  acceptsChildren: false,
  manual: {
    name,
    oneLiner: 'External resource link card',
    description:
      'The Resources block displays an external link with title, optional description, and an external link icon. Use it to provide curated references, guides, or further reading—not for primary CTAs. The entire card is clickable and opens in a new tab. Often used in groups of 3-6 at the end of reports.',
    api: 'title (required): Link text/heading. description (optional): Brief explanation of the resource. url (required): External URL (must be valid URL format). Does NOT accept children.',
    visual:
      'Full-width outlined card (Item component with outline variant) featuring title (semibold), optional description (muted), and ExternalLink icon (h-5 w-5) on the right. Entire card has hover state (hover:bg-gray-100). Opens in new tab with proper rel attributes.',
    example:
      '<Resources title="Email Marketing Best Practices Guide" description="Comprehensive playbook covering segmentation, automation, and conversion optimization" url="https://example.com/guides/email-marketing" />',
  },
} satisfies BlockModule<typeof ResourceProps>;
