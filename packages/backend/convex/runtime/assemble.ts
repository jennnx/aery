import { toPascalFromKebab } from '@aery/ui/components/blocks/names';
import z from 'zod';
import { sanitizeRichTextForMDXChildren } from './mdx_sanitize';
import type { BlockSpec, ResultPlan } from './types';
import { BlockSpecSchema } from './types';

// Types are imported from ./types

function normalizeComponentTag(identifier: string): string {
  // Kebab-case only per schema; delegate to centralized map
  return toPascalFromKebab(identifier);
}

function serializePropValue(value: unknown): string {
  if (typeof value === 'string') {
    // Escape inner double quotes minimally
    const escaped = value.replace(/"/g, '&quot;');
    return `"${escaped}"`;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return `{${String(value)}}`;
  }
  // For arrays/objects (should be rare in our blocks), JSON-stringify inside braces
  return `{${JSON.stringify(value)}}`;
}

function serializeProps(props: Record<string, unknown> | undefined): string {
  if (!props) return '';
  // Exclude children and richText from attributes
  const entries = Object.entries(props).filter(
    ([k, v]) => v !== undefined && k !== 'children' && k !== 'richText'
  );
  if (entries.length === 0) return '';
  return ` ${entries.map(([k, v]) => `${k}=${serializePropValue(v)}`).join(' ')}`;
}

function renderBlockToMDX(spec: BlockSpec): string {
  // Accept both kebab-case registry name or PascalCase componentName in plan
  const tag = normalizeComponentTag(spec.component);
  const propsStr = serializeProps(spec.props);

  // If richText is provided, render as children (e.g., SnapShot)
  const RichTextSchema = z.object({ richText: z.string() });
  const rt = RichTextSchema.safeParse(spec.props);
  if (rt.success && rt.data.richText.trim().length > 0) {
    const safe = sanitizeRichTextForMDXChildren(rt.data.richText, {
      componentName: tag,
      removePlaceholders: true,
    });
    return `<${tag}${propsStr}>\n\n${safe}\n\n</${tag}>`;
  }

  // If there are structured children blocks, render recursively inside
  const ChildrenSchema = z.object({ children: z.array(BlockSpecSchema) });
  const ch = ChildrenSchema.safeParse(spec.props);
  if (ch.success && ch.data.children.length > 0) {
    const childMDX = ch.data.children.map(renderBlockToMDX).join('\n');
    return `<${tag}${propsStr}>\n${childMDX}\n</${tag}>`;
  }

  // Self-closing when no children/richText
  return `<${tag}${propsStr} />`;
}

export function assembleMdxFromPlan(plan: ResultPlan): string {
  const lines = plan.md.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  for (const line of lines) {
    const m = line.match(/^\s*\[\[BLOCK:([A-Za-z0-9_-]{1,40})\]\]\s*$/);
    if (m?.[1]) {
      const id = m[1];
      const spec = plan.blocks[id];
      if (spec) {
        out.push(renderBlockToMDX(spec));
      }
      // If missing spec, drop the placeholder silently
      continue;
    }
    out.push(line);
  }
  return out.join('\n').trim();
}

export default assembleMdxFromPlan;
