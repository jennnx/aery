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
    componentName: 'Resources',
    oneLiner: 'External resource link card',
    description:
      'The Resources block displays an external link with title, optional description, and an external link icon. Use it to provide curated references, guides, articles, documentation, or further reading—not for primary CTAs. Use <Cta> for action-oriented links (Sign up, Start, Schedule, etc.). Often used in groups of 3-6 at the end of reports for multiple related informational links. If none apply, then please by default keep as a standard Markdown link.',
    props: {
      title: {
        type: 'string',
        required: true,
        description: 'Link text or heading for the resource',
      },
      description: {
        type: 'string',
        required: false,
        description: 'Brief explanation of what the resource contains',
      },
      url: {
        type: 'url',
        required: true,
        description: 'External URL for the resource',
      },
    },
    visual:
      'Full-width outlined card with title, optional description, and ExternalLink icon on the right. Entire card is clickable with hover state. Opens in new tab.',
    example:
      '{ "component": "resources", "props": { "title": "Email Marketing Best Practices Guide", "description": "Comprehensive playbook covering segmentation, automation, and conversion optimization", "url": "https://example.com/guides/email-marketing" } }',
    acceptsChildren: false,
  },
} satisfies BlockModule<typeof ResourceProps>;
